import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  createSncfClient,
  buildQuery,
  isStopAreaId,
  uicOfStopArea,
  API_URL,
} from '../src/sncf-api.js';

/**
 * @description A fake fetch answering from a list.
 * @param {Array<{ status: number, body?: unknown, headers?: object }|Error>} answers - The answers, in order.
 * @returns {Function} The fetch, with `calls`.
 */
function fakeFetch(answers) {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    const next = answers.shift();
    if (next instanceof Error) {
      throw next;
    }
    return {
      ok: next.status >= 200 && next.status < 300,
      status: next.status,
      headers: new Map(Object.entries(next.headers ?? {})),
      json: async () => {
        if (next.body === undefined) {
          throw new SyntaxError('no body');
        }
        return next.body;
      },
    };
  };
  fetchImpl.calls = calls;
  return fetchImpl;
}

const client = (fetchImpl, counter = { n: 0 }) =>
  createSncfClient({
    getApiKey: () => 'the-key',
    getUserAgent: () => 'gladys-sncf/test',
    onRequest: () => {
      counter.n += 1;
    },
    fetchImpl,
    retryDelayMs: 0,
  });

test('authenticates with the key as the Basic user name, and counts the request', async () => {
  const fetchImpl = fakeFetch([{ status: 200, body: { pt_objects: [] } }]);
  const counter = { n: 0 };
  await client(fetchImpl, counter).searchStations('Rennes');
  const [{ url, options }] = fetchImpl.calls;
  assert.ok(url.startsWith(`${API_URL}pt_objects?`));
  assert.ok(url.includes('type%5B%5D=stop_area'));
  assert.equal(
    options.headers.Authorization,
    `Basic ${Buffer.from('the-key:').toString('base64')}`,
  );
  assert.equal(options.headers['User-Agent'], 'gladys-sncf/test');
  assert.equal(counter.n, 1);
});

test('keeps the stop areas of a search, with their names', async () => {
  const fetchImpl = fakeFetch([
    {
      status: 200,
      body: {
        pt_objects: [
          {
            id: 'stop_area:SNCF:87471003',
            name: 'Rennes (Rennes)',
            embedded_type: 'stop_area',
            stop_area: { id: 'stop_area:SNCF:87471003', name: 'Rennes' },
          },
          { id: 'admin:fr:35238', name: 'Rennes', embedded_type: 'administrative_region' },
        ],
      },
    },
  ]);
  assert.deepEqual(await client(fetchImpl).searchStations('Rennes'), [
    { id: 'stop_area:SNCF:87471003', name: 'Rennes', label: 'Rennes (Rennes)', uic: '87471003' },
  ]);
});

test('turns "no_solution" into an empty journey list', async () => {
  const fetchImpl = fakeFetch([
    { status: 404, body: { error: { id: 'no_solution', message: 'no solution found' } } },
  ]);
  const answer = await client(fetchImpl).journeys({
    from: 'a',
    to: 'b',
    datetime: '20261012T070000',
    count: 4,
    freshness: 'realtime',
  });
  assert.deepEqual(answer.journeys, []);
  const url = new URL(fetchImpl.calls[0].url);
  assert.equal(url.searchParams.get('data_freshness'), 'realtime');
  assert.equal(url.searchParams.get('max_nb_transfers'), '0');
  assert.equal(url.searchParams.get('direct_path'), 'none');
});

test('reports a refused key without retrying (the real 401 has no error id)', async () => {
  const fetchImpl = fakeFetch([
    { status: 401, body: { message: 'Token absent in the database You can get one at …' } },
  ]);
  await assert.rejects(client(fetchImpl).searchStations('x'), (err) => {
    assert.equal(err.isAuth, true);
    assert.match(err.message, /Token absent/);
    return true;
  });
  assert.equal(fetchImpl.calls.length, 1);
});

test('reads the Retry-After of an exhausted quota, an hour by default', async () => {
  await assert.rejects(
    client(fakeFetch([{ status: 429, body: {}, headers: { 'retry-after': '120' } }])).get('places'),
    (err) => err.isQuota && err.retryAfter === 120,
  );
  await assert.rejects(
    client(fakeFetch([{ status: 429 }])).get('places'),
    (err) => err.isQuota && err.retryAfter === 3600,
  );
});

test('retries a server error or a network failure once', async () => {
  const fetchImpl = fakeFetch([new Error('ECONNRESET'), { status: 200, body: { ok: 1 } }]);
  assert.deepEqual(await client(fetchImpl).get('x'), { ok: 1 });
  const failing = fakeFetch([
    { status: 503, body: {} },
    { status: 502, body: {} },
  ]);
  await assert.rejects(client(failing).get('x'), (err) => err.status === 502);
  assert.equal(failing.calls.length, 2);
});

test('reads a station by id, null when the SNCF does not know it', async () => {
  const fetchImpl = fakeFetch([
    { status: 200, body: { stop_areas: [{ id: 'stop_area:SNCF:87471003', name: 'Rennes' }] } },
    { status: 404, body: { error: { id: 'unknown_object', message: 'nope' } } },
  ]);
  const sncf = client(fetchImpl);
  assert.equal((await sncf.getStation('stop_area:SNCF:87471003')).name, 'Rennes');
  assert.equal(await sncf.getStation('stop_area:SNCF:00000000'), null);
  assert.equal(await sncf.getStation('Rennes'), null);
  assert.equal(fetchImpl.calls.length, 2);
});

test('refuses to call without a key', async () => {
  const sncf = createSncfClient({
    getApiKey: () => '',
    getUserAgent: () => 'x',
    fetchImpl: () => {},
  });
  await assert.rejects(sncf.get('places'), (err) => err.isAuth);
});

test('builds the query strings and recognizes stop areas', () => {
  assert.equal(buildQuery({ a: 1, b: undefined, 'c[]': ['x', 'y'] }), 'a=1&c%5B%5D=x&c%5B%5D=y');
  assert.ok(isStopAreaId('stop_area:SNCF:87471003'));
  assert.ok(!isStopAreaId('stop_area:SNCF:87471003/../x'));
  assert.ok(!isStopAreaId('87471003'));
  // The ids of the NeTEx referential (24 November 2026).
  assert.ok(isStopAreaId('stop_area:SNC:FR::LMU:7bdfb4d0-cb0a-11e8-8bfa-f784c1c7c611:'));
  assert.ok(isStopAreaId('stop_area:IDFM:73626'));
  assert.ok(!isStopAreaId('stop_area:SNCF:x y'));
  assert.ok(!isStopAreaId('stop_area:SNCF:x?y=1'));
});

test('reads the UIC code of a station from its codes, then from its old id', () => {
  const id = 'stop_area:SNCF:FR::StopPlace:1:LOC';
  assert.equal(uicOfStopArea({ id, codes: [{ type: 'uic', value: '87471003' }] }), '87471003');
  assert.equal(uicOfStopArea({ id, codes: [{ type: 'UIC8', value: '0087471003' }] }), '87471003');
  assert.equal(uicOfStopArea({ id, codes: [{ type: 'source', value: '87471003' }] }), '');
  assert.equal(uicOfStopArea({ id: 'stop_area:SNCF:87471003' }), '87471003');
  assert.equal(uicOfStopArea(null), '');
});

const LYON = 'stop_area:SNC:FR::LMU:6af3bc70-cb0a-11e8-8bfa-f784c1c7c611:';

test('finds a station by UIC code, held by its stop points', async () => {
  const fetchImpl = fakeFetch([
    {
      status: 200,
      body: { stop_points: [{ id: 'x' }, { stop_area: { id: LYON, name: 'Lyon Part Dieu' } }] },
    },
    { status: 404, body: { error: { id: 'unknown_object', message: 'x' } } },
    { status: 401, body: { message: 'refused' } },
  ]);
  const sncf = client(fetchImpl);
  assert.deepEqual(await sncf.getStationByUic('87723197'), {
    id: LYON,
    name: 'Lyon Part Dieu',
    label: '',
    uic: '87723197',
  });
  const url = new URL(fetchImpl.calls[0].url);
  assert.ok(url.pathname.endsWith('/stop_points'));
  assert.equal(url.searchParams.get('filter'), 'stop_point.has_code(UIC,87723197)');
  assert.equal(await sncf.getStationByUic('87000000'), null);
  await assert.rejects(sncf.getStationByUic('87723197'), (err) => err.isAuth);
});

test('reads the UIC code of a station from its stop points, the lowest of several', async () => {
  const point = (value) => ({ codes: [{ type: 'UIC', value }] });
  const fetchImpl = fakeFetch([
    {
      status: 200,
      body: { stop_points: [{ codes: [] }, point('87686030'), point('87686006')] },
    },
    { status: 200, body: { stop_points: [] } },
  ]);
  const sncf = client(fetchImpl);
  assert.equal(await sncf.getUic(LYON), '87686006');
  assert.equal(await sncf.getUic(LYON), '');
  const path = decodeURIComponent(new URL(fetchImpl.calls[0].url).pathname);
  assert.ok(path.endsWith(`/stop_areas/${LYON}/stop_points`));
});

test('leaves the urban transit out, the RER only when asked', async () => {
  const fetchImpl = fakeFetch([1, 2, 3].map(() => ({ status: 200, body: {} })));
  const sncf = client(fetchImpl);
  await sncf.journeys({ from: 'a', to: 'b', datetime: 'x', count: 4, freshness: 'realtime' });
  await sncf.departures({ stopArea: LYON, fromDatetime: 'x', count: 9 });
  await sncf.departures({ stopArea: LYON, fromDatetime: 'x', count: 9, rapidTransit: false });
  const forbidden = fetchImpl.calls.map(({ url }) =>
    new URL(url).searchParams.getAll('forbidden_uris[]'),
  );
  const urban = ['physical_mode:Metro', 'physical_mode:Tramway', 'physical_mode:Bus'];
  assert.deepEqual(forbidden, [urban, urban, [...urban, 'physical_mode:RapidTransit']]);
});

test('tells a station the API no longer knows from other failures', async () => {
  const fetchImpl = fakeFetch([
    { status: 404, body: { error: { id: 'unknown_object', message: 'Invalid id' } } },
    { status: 404, body: { error: { id: 'no_origin', message: 'no origin' } } },
    { status: 404, body: { error: { id: 'date_out_of_bounds', message: 'x' } } },
  ]);
  const sncf = client(fetchImpl);
  const request = { from: 'a', to: 'b', datetime: '20261124T070000', count: 4 };
  await assert.rejects(sncf.journeys(request), (err) => err.isUnknownStation);
  await assert.rejects(sncf.journeys(request), (err) => err.isUnknownStation);
  await assert.rejects(sncf.journeys(request), (err) => !err.isUnknownStation);
});

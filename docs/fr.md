# SNCF

Cette intégration suit **vos trains SNCF en temps réel** dans Gladys : les prochains départs de vos trajets (domicile → travail, retour…), leurs **retards**, les **suppressions** et leur motif. Elle les transforme en appareils, en déclencheurs de scène (« mon train est supprimé », « mon train part dans 15 minutes ») et en widgets de tableau de bord.

Les données viennent de l'**API officielle de la SNCF** : temps réel pour les TGV INOUI, OUIGO, Intercités, TER, Lyria et Eurostar. Les **Transilien** n'y sont qu'en horaires théoriques (ni retards ni suppressions).

> Intégration communautaire, sans lien avec la SNCF.

## Configuration

### 1. Obtenir une clé d'API (gratuit)

1. Ouvrez la page [Token développeur](https://numerique.sncf.com/startup/api/token-developpeur/) de la SNCF.
2. Renseignez prénom, nom et email, acceptez les conditions d'utilisation.
3. La clé (un identifiant de 36 caractères, du type `0f1e2d3c-4b5a-…`) arrive par email.

Si la page ne s'ouvre pas (elle est en panne depuis fin octobre 2026), écrivez à l'équipe de l'API SNCF, [contact.api@sncf.fr](mailto:contact.api@sncf.fr).

La clé gratuite autorise **5 000 requêtes par jour**. L'intégration les compte elle-même et ralentit avant la limite : au-delà, la SNCF bloque la clé pendant des heures.

### 2. Renseigner l'intégration

| Champ                 | Rôle                                                                                           |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| **Clé d'API**         | obligatoire                                                                                    |
| **Trajet 1, 2, 3**    | gare de départ et gare d'arrivée (seuls les **trains directs** sont suivis)                    |
| **Plage horaire**     | optionnelle, par exemple `07:00-09:30` : les trains partant dans cette plage                   |
| **Jours de trajet**   | optionnels, par exemple du lundi au vendredi (vide : tous les jours)                           |
| **Trains suivis**     | combien de prochains trains par trajet (4 par défaut)                                          |
| **Seuil de retard**   | à partir de combien de minutes un train compte comme « en retard » (5 par défaut)              |
| **Rafraîchissements** | toutes les 3 minutes autour de la plage, toutes les 30 minutes le reste du temps (par défaut)  |
| **Langue**            | des noms d'appareils et des textes de scène (automatique : la langue de votre tableau de bord) |

Pour une gare, vous pouvez saisir :

- son **nom** : « Rennes », « Lyon Part Dieu », « Paris Montparnasse » — le premier résultat de la recherche SNCF est retenu ;
- son **code UIC** : « 87471003 » ;
- son **identifiant** : « stop_area:SNC:FR::LMU:7bdfb4d0-cb0a-11e8-8bfa-f784c1c7c611: ».

Si le nom ne donne pas la bonne gare, utilisez le bouton **Chercher une gare** : il affiche les gares correspondantes avec leur identifiant, à copier dans le champ du trajet.

Enregistrez, puis cliquez sur **Tester la connexion** : pour chaque trajet, il indique le nombre de trains trouvés et l'heure du prochain.

#### La plage horaire

Avec une plage horaire, l'intégration suit les trains de la **prochaine plage** : ceux du jour tant qu'elle n'est pas terminée, puis ceux du prochain jour de trajet. Le soir, le widget montre déjà les trains du lendemain matin, et une suppression annoncée la veille déclenche votre scène la veille.

Elle lit aussi l'API souvent **seulement autour de la plage** (d'une heure avant jusqu'à sa fin), ce qui économise le quota : environ 250 requêtes par jour pour un trajet avec une plage de 2 h 30, contre 800 sans plage.

### 3. Ajouter les appareils

Dans l'onglet **Découverte**, chaque trajet apparaît comme un appareil « SNCF – _départ_ → _arrivée_ ». Ajoutez-le et placez-le dans une pièce. Les widgets et les scènes fonctionnent aussi sans appareil, mais le choix du trajet dans leurs réglages passe par la liste des appareils.

| Fonctionnalité               | Valeur                                                                  |
| ---------------------------- | ----------------------------------------------------------------------- |
| **Prochain train**           | texte, par exemple « 07:42 · TER 858311 · +5 min » ou « … · supprimé »  |
| **Retard du prochain train** | en minutes, celui du prochain train qui circule (0 à l'heure)           |
| **Trains perturbés**         | combien de trains suivis sont en retard (au-delà du seuil) ou supprimés |

Exemples de scènes sur ces valeurs : « si le retard du prochain train dépasse 10 minutes, allumer la lampe du couloir en orange », « si des trains sont perturbés, l'annoncer sur l'enceinte ».

Dans l'écran **Appareils**, le badge de chaque trajet indique **cloud** tant que l'API SNCF répond, **injoignable** quand sa dernière lecture a échoué, et passe à l'orange quand les lectures sont en pause à cause du quota quotidien.

## Scènes

### Déclencheurs

| Déclencheur                | Quand                                                                                            | Filtres                  |
| -------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------ |
| **SNCF : train en retard** | un train suivi prend du retard (à partir du seuil), puis à nouveau s'il dépasse 15 et 30 minutes | trajet, niveau de retard |
| **SNCF : train supprimé**  | un train suivi est supprimé, ou ne dessert plus une gare du trajet                               | trajet                   |
| **SNCF : départ imminent** | un train suivi part dans 5, 10, 15, 20, 30, 45 ou 60 minutes                                     | trajet, minutes          |

Le **départ imminent** se compte sur l'heure de départ **en temps réel** : si votre train de 7 h 42 a 5 minutes de retard, « départ dans 15 minutes » arrive à 7 h 32, pas à 7 h 27. Pratique pour « pars maintenant ».

Chaque déclencheur fournit des variables : trajet, numéro et type du train, direction, date, heures prévue et estimée, retard, motif, et un **résumé** prêt à envoyer, par exemple :

> Rennes → Nantes : le TER 858311 de 07:42 a 18 min de retard, départ à 08:00. Motif : Panne de signalisation.

Chaque événement ne se déclenche qu'**une fois par train**, même après un redémarrage de l'intégration.

### Action

**SNCF : prochains trains** donne le prochain train d'un trajet (heures, retard, état, motif, minutes avant le départ, nombre de trains perturbés) et une phrase qui résume les suivants :

> Rennes → Nantes : le TER 858311 de 07:42 a 5 min de retard, départ à 07:47. Ensuite : 08:12 à l'heure, 08:42 supprimé.

Exemple : chaque matin de semaine à 7 h, « SNCF : prochains trains », puis envoyer `résumé` sur Telegram.

## Widgets

![Le widget « Trajet SNCF » (les prochains trains de Rennes à Nantes, dont un supprimé et un en retard) à côté du widget « Départs SNCF » (le tableau des départs de Rennes) — illustration générée, pas une capture d’écran](https://raw.githubusercontent.com/William-De71/gladys-sncf/main/docs/assets/widgets.fr.png)

| Widget           | Contenu                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Trajet SNCF**  | l'heure du prochain départ et le temps restant, puis chaque train avec un badge à l'heure / +N min / supprimé ; touchez un train perturbé pour lire le motif |
| **Départs SNCF** | le tableau des départs d'une gare, toutes directions : une gare saisie dans les réglages du widget, ou la gare de départ d'un trajet                         |

## Limites

- Seuls les **trains directs** sont suivis (pas de correspondance).
- **Transilien** : horaires théoriques seulement, sans retards ni suppressions (limite de l'API SNCF).
- La **voie** n'est pas fournie par l'API officielle.
- Un train supprimé disparaît des données temps réel de la SNCF : l'intégration le retrouve en comparant avec les horaires théoriques, puis le confirme sur le tableau des départs de la gare. Si la confirmation est impossible, le train reste affiché comme prévu plutôt que d'être annoncé supprimé à tort.

## Dépannage

| Message                                      | Que faire                                                                                                                        |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| « La clé d'API SNCF est refusée »            | vérifiez la clé copiée depuis l'email (sans espace)                                                                              |
| « Gare introuvable : … »                     | utilisez le bouton **Chercher une gare** et copiez l'identifiant proposé                                                         |
| « Quota quotidien de l'API SNCF atteint »    | la SNCF a bloqué la clé jusqu'à l'heure indiquée : réduisez le nombre de trajets sans plage horaire ou augmentez les intervalles |
| « Aucun train trouvé sur la période suivie » | pas de train direct dans la plage horaire : vérifiez les gares et la plage, ou videz-la                                          |
| Noms d'appareils ou résumés en anglais       | réglez **Langue des textes** dans les réglages, ou ouvrez une fois un widget SNCF                                                |

# Release Notes - Version 1.0.6

## Nouveautés et Améliorations
- **Gestion des Remplacements Optimisée :**
  - Ajout du nombre total de rotations/changements sous chaque joueur sous forme de pilule.
  - Ajout du chronomètre exact en temps réel ("temps en cours") pour savoir depuis combien de minutes un joueur se trouve spécifiquement sur le Banc ou sur le Terrain.
  - Tri automatisé des listes : Le remplaçant prioritaire à faire monter est toujours premier. Le joueur titulaire devant sortir en priorité est premier.
  - Affichage d'un "Badge de Priorité" dynamique (1, 2, 3...) orange ou bleu directement sur l'avatar du joueur pour des décisions accélérées en un coup d'œil.
- **Fiabilité Audio et Alarme iOS :** 
  - L'alarme s'entend désormais même si l'interrupteur mute du téléphone est sur "Silencieux".
  - Réécriture totale du moteur de son : Lorsque l'application est au premier plan, un nouvel oscillateur WebAudio natif ultra-fiable joue l'alarme, contournant les bugs complexes de "Mute" de Safari iOS. 
  - **Arrière-Plan (Background) :** Si l'écran est verrouillé, c'est l'OS lui-même (iOS ou Android) qui récupère le minuteur et s'assure qu'une alarme puissante de 15 secondes retentit pour le coach, même au fond d'une poche.
- **Affichage de version :** Le numéro de build exact se trouve dorénavant en bas de l'écran d'accueil de l'application.

## Corrections de Bugs
- **Bug du Timer Actif (`+`) :** Correction d'un bug critique où l'utilisation du bouton `+` ou `-` générait des dizaines d'alarmes OS fantômes simultanées.
- **Contrôle d'Arrêt (STOP) :** Le bouton STOP coupe désormais instantanément et proprement la piste audio sans aucun freeze.

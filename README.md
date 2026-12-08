# Système

Application personnelle d'organisation, en quatre grandes parties :

- **Tableau de bord** : tracking hebdomadaire — tâches de chaque jour, taux d'exécution en pourcentages,
  courbe jour par jour (vs semaine précédente) et évolution sur 8 semaines.
- **Workspace** : Focus (horloge à volets, minuteurs, ambiance musicale : pluie, bruit brun, 40 Hz, 10 Hz,
  YouTube, Spotify, SoundCloud ou tout lien audio), Journée & journal, emploi du temps, calendrier.
- **News** : « Aujourd'hui » (cyber, IA, tech et business réunis), un onglet par thématique, veille personnelle
  (articles sauvegardés + notes), gestion des sources.
- **Domaines** : Parcours cyber, Business et Skills, chacun avec Statistiques · Objectifs · onglet spécifique
  (Certifications / Mes business / Compétences) · Plans d'action · Brainstorm.

Portefeuille (en francs CFA — XOF — par défaut) et Paramètres restent accessibles en bas du menu.

- 100 % statique (HTML/CSS/JS), aucune dépendance.
- Les données restent **dans ton navigateur** (localStorage). Pense à exporter une sauvegarde
  depuis *Paramètres* ; utilise *Importer* pour les retrouver sur un autre appareil.
- Les flux RSS passent par un relais public (rss2json par défaut, AllOrigins en secours) car les navigateurs
  bloquent leur lecture directe ; seule l'adresse du flux lui est transmise.

Raccourcis : `Ctrl+K` recherche · `N` nouvelle tâche · `Espace` pomodoro (onglet Focus).

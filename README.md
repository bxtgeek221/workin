# Système

Application personnelle d'organisation, en quatre grandes parties :

- **Tableau de bord** : vue complète et tracking global (tâches, objectifs par domaine, focus de la semaine,
  finances, goals, régularité, news à lire).
- **Workspace** : Focus & minuteurs pomodoro (avec tâches du jour et notes de session), Journée & journal,
  emploi du temps des trois domaines, calendrier.
- **News** : fil d'actus RSS par domaine, veille personnelle (articles sauvegardés + notes), gestion des sources.
- **Domaines** : Parcours cyber, Business et Skills, chacun avec Statistiques · Objectifs · onglet spécifique
  (Certifications / Mes business / Compétences) · Plans d'action · Brainstorm.

Portefeuille et Paramètres restent accessibles en bas du menu.

- 100 % statique (HTML/CSS/JS), aucune dépendance.
- Les données restent **dans ton navigateur** (localStorage). Pense à exporter une sauvegarde
  depuis *Paramètres* ; utilise *Importer* pour les retrouver sur un autre appareil.
- Les flux RSS passent par un relais public (rss2json par défaut, AllOrigins en secours) car les navigateurs
  bloquent leur lecture directe ; seule l'adresse du flux lui est transmise.

Raccourcis : `Ctrl+K` recherche · `N` nouvelle tâche · `Espace` pomodoro (onglet Focus).

# DemoLab V0.5 — hébergement HTTPS de test
Le ZIP d'origine reste inchangé pour Windows/Mac. L'hébergement de prévisualisation nécessite le lancement ci-dessous sur un serveur HTTPS.
- Installer `pip install -r requirements.txt`.
- Définir `DEMOLAB_PUBLIC_ORIGIN` avec l'adresse HTTPS finale exacte (sans chemin ; Render peut fournir RENDER_EXTERNAL_URL).
- Démarrer `gunicorn --workers 1 --threads 8 --timeout 240 --bind 0.0.0.0:$PORT web_server:application`; vérifier `/healthz`.
- Conserver une seule instance : les sessions serveur expirent en 15 minutes et sont invalidées au redémarrage. Cookies Secure/HttpOnly/SameSite Strict. Ne pas exposer server.py.
- Configurer les URL de redirection Supabase pour l'adresse finale (account.html et récupération) sans retirer celles de Windows/Mac. Confirmer les e-mails avant connexion.
- Les fichiers du studio et les rôles sont contrôlés par le serveur. Les opérations sensibles cloud passent par son proxy authentifié, sans clé serveur dans le navigateur.
- Le serveur IA est **désactivé par défaut** : un hébergement gratuit standard n'a pas assez de RAM pour Qwen. Le mode en local reste disponible. L'IA serveur peut être activée uniquement après dimensionnement et accord de budget (`DEMOLAB_ENABLE_SERVER_AI=1`, modèle vérifié installé côté hôte). Aucun paiement, API payante ou abonnement n'est activé.
- Préversion privée/test, pas de garantie commerciale. Le stockage de projets cloud est inchangé ; les médias locaux restent sur l'appareil.

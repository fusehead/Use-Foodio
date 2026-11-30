# Foodio - VPS and app signing security checklist

## 1. Deploy the website (every update)
    npm ci && npm run build
    rsync -a --delete dist/ user@YOUR_VPS:/var/www/foodio/
    # one time: copy deploy/nginx-foodio.conf, then
    sudo nginx -t && sudo systemctl reload nginx

## 2. Harden the server (one time, as root; keep a second SSH window open while you do it)
    adduser deploy && usermod -aG sudo deploy          # work as `deploy`, not root
    mkdir -p /home/deploy/.ssh && cp ~/.ssh/authorized_keys /home/deploy/.ssh/ && chown -R deploy:deploy /home/deploy/.ssh
    # /etc/ssh/sshd_config  ->  PermitRootLogin no   and   PasswordAuthentication no   (only after your key login works!)
    sudo systemctl reload ssh
    sudo ufw default deny incoming && sudo ufw default allow outgoing
    sudo ufw allow OpenSSH && sudo ufw allow 80,443/tcp && sudo ufw enable
    sudo apt update && sudo apt install -y fail2ban unattended-upgrades certbot python3-certbot-nginx
    sudo dpkg-reconfigure -plow unattended-upgrades    # automatic security updates
    sudo certbot --nginx -d usefoodio.com -d www.usefoodio.com

## 3. Private Android signing key (replaces the public debug.keystore)
WARNING: changing the key means phones that already have the app must uninstall and reinstall once.
    keytool -genkeypair -v -keystore foodio.keystore -alias androiddebugkey -storepass android -keypass android \
            -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Foodio, O=MABC Technologies, C=BD"
    base64 -w0 foodio.keystore      # copy this text
GitHub repo -> Settings -> Secrets and variables -> Actions -> New secret `ANDROID_KEYSTORE_BASE64` = that text.
Keep a backup of foodio.keystore somewhere private (NOT in the repo). If you lose it you can never update the app.
After the first successful build with it, delete android-res/debug.keystore from the repo.

## 4. Firebase
- Rotate the Admin SDK key (Firebase Console -> Project settings -> Service accounts), delete the old one.
- Enable App Check (Console -> App Check) to block scripted abuse of the public phone->email lookup.
- Google Cloud Console -> Credentials: restrict the Maps and Firebase API keys to usefoodio.com (HTTP referrers) and the Android package + SHA-1.

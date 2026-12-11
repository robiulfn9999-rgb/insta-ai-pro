# INSTA AI PRO — Mobile + Website package

এই প্যাকেজে একই frontend থেকে:
- PC browser website
- Android PWA (browser থেকে install)
- Capacitor Android project setup (APK build করার source)
ব্যবহার করা যাবে।

## গুরুত্বপূর্ণ বাস্তবতা
এই ZIP-এ তৈরি APK ফাইল নেই। এই environment-এ Android SDK/Gradle build chain নেই, তাই সরাসরি signed APK compile করা সম্ভব হয়নি। Windows PC-তে Android Studio + Android SDK ইনস্টল করে APK build করতে হবে।

## Website
1. Node.js LTS ইনস্টল।
2. `.env.example` কপি করে `.env` বানাও।
3. নতুন API key শুধু server-side `.env`-এ রাখো।
4. `npm install`
5. `npm start`
6. Local test: http://localhost:3000
7. Public website করতে HTTPS hosting/server লাগবে। Domain/hosting account তোমার নিয়ন্ত্রণে থাকতে হবে।

## Android APK
1. Android Studio ও Android SDK ইনস্টল করো।
2. Public backend deploy করার পর `public/config.js`-এ backend URL বসাও।
3. `build-android.bat` চালাও।
4. Android Studio খুললে Build > Build Bundle(s) / APK(s) > Build APK(s)।
5. Debug APK path: `android/app/build/outputs/apk/debug/app-debug.apk`।
6. Public distribution-এর জন্য release signing ও security review দরকার।

## ফোনে APK ছাড়া ব্যবহার
Public HTTPS website খুলে Chrome menu > Install app / Add to Home screen ব্যবহার করলে PWA হিসেবে ফোনে ইনস্টল করা যায়। এটি native APK নয়, তবে app-এর মতো খোলে।

## API key নিরাপত্তা
OpenAI/Runway key APK বা browser-এ রাখা যাবে না। Server `.env`-এ রাখতে হবে। Chat-এ প্রকাশিত key revoke করে নতুন key তৈরি করবে।

## Instagram automation
এখনকার server হলো starter. Real Instagram publish, Insights, OAuth token exchange/refresh, background scheduler, public media hosting, database, Meta app permissions/review এখনও সম্পূর্ণ করতে হবে। শুধু OpenAI ও Runway keys দিয়ে Instagram publish সম্ভব নয়।

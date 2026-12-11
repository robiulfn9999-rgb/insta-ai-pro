# INSTA AI PRO Starter v1.1

## Windows 10-এ চালানো
1. Node.js LTS ইনস্টল করো।
2. এই ফোল্ডারে Command Prompt খোলো।
3. `npm install`
4. `.env.example` কপি করে `.env` নাম দাও।
5. `.env`-এ নিজের নতুন OpenAI ও Runway API key বসাও। চ্যাটে প্রকাশিত পুরোনো key ব্যবহার কোরো না।
6. `npm start`
7. Browser-এ `http://localhost:3000` খোলো।
8. Admin password `.env`-এর `ADMIN_PASSWORD`।

## Desktop shell
`npm start` চালু রেখে অন্য Command Prompt-এ `npm run desktop` চালাও। এটি Electron window; এখনো signed Windows installer (.exe) নয়।

## বর্তমান build-এ
- Admin login
- OpenAI story/script/caption generation
- Runway text-to-video task request
- Local schedule draft queue
- Meta OAuth configuration gate
- Browser website + Electron desktop shell

## Production-এ যাওয়ার আগে বাকি
Meta OAuth callback ও token exchange, secure token storage/refresh, Instagram publishing pipeline, public media hosting, background scheduler, webhook, database, Meta App Review/permissions, HTTPS, secure session store, rate limiting, CSRF protection, backup, audit, Windows installer/signing এবং deployment।

Schedule এখন draft হিসেবে সেভ হয়; নিজে Instagram-এ publish করে না। Meta professional Business/Creator account এবং অনুমতি লাগে। শুধু OpenAI/Runway key দিয়ে Instagram publish করা যায় না।

## Secrets
`.env` কখনো chat/GitHub-এ দেবে না। Public deployment-এর আগে `ADMIN_PASSWORD` বদলাবে; chat-এ প্রকাশিত password public site-এর জন্য নিরাপদ নয়। `SESSION_SECRET` দীর্ঘ random value দাও। API খরচ হতে পারে; OpenAI API billing ও Runway API credits আলাদা।

Official docs:
- https://developers.openai.com/api/docs/quickstart
- https://docs.dev.runwayml.com/api/
- https://developers.facebook.com/docs/instagram-platform/

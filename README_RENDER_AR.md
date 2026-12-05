# AJDA V7 — Render deployment add-on

هذا التحديث يضيف خادمًا واحدًا يستضيف ملفات React المبنية ويتصل بـ Gemini عبر `/intent` على نفس النطاق. لا يستبدل الخادم المحلي أو ملفات الواجهة.

1. انسخ `server/render-server.mjs` إلى `D:\AJDA\server\render-server.mjs`.
2. ارفع المشروع الحالي مع `package.json` (و`package-lock.json` بعد التثبيت) وملف الخادم الجديد إلى GitHub. لا ترفع المفاتيح أو `.env` أو `node_modules` أو البيانات الحقيقية.
3. في Render: New > Web Service > اختر المستودع. Runtime: Node. Build Command: `npm install && npm run build`. Start Command: `node server/render-server.mjs`. Health Check Path: `/healthz`.
4. أضف Environment Variables من لوحة Render:
   - `GEMINI_API_KEY`: مفتاح جديد وسري من Google AI Studio.
   - `GEMINI_MODEL`: `gemini-3.1-flash-lite` (أو نموذج مدعوم في حسابك).
   - `VITE_AJDA_AGENT_URL`: `/intent` (لا يحتوي أسرارًا).
   - `AJDA_DEMO_PASSWORD`: كلمة مرور قوية وفريدة لا تقل عن 12 حرفًا، يفضل 20 حرفًا عشوائيًا.
   - `NODE_VERSION`: `22.16.0` أو إصدار LTS أحدث يدعم Vite.
5. بعد النشر افتح رابط HTTPS. اسم المستخدم `ajda` وكلمة المرور هي التي وضعتها في Render. أرسل كلمة مرور العرض للجنة عبر قناة خاصة إن كان مسموحًا؛ لا تضفها إلى المستودع أو رابط الموقع. إذا كان المطلوب موقعًا عامًا بلا كلمة مرور، استخدم Static Site بالبديل المحلي بدل كشف API المدفوع.
6. إذا تغير النطاق، اضبط `AJDA_ORIGIN` على أصل النطاق المطلوب إذا لم يكن `RENDER_EXTERNAL_URL` موجودًا أو مطابقًا. الخادم يرفض طلبات API من أصول أخرى. لا تضف المفتاح إلى أي متغير VITE.

الحماية مناسبة لديمو اصطناعي مغلق فقط: HTTP Basic عبر HTTPS، حد 100 طلب للساعة لكل عملية خادم وطلبان متزامنان، والحد يعاد عند إعادة تشغيل الخادم ولا يمثل حماية إنتاجية أو حد فاتورة مضمون. استخدم حدود المشروع في Google وراقب الاستخدام. لا تدخل بيانات طبية فعلية. لم يتم اختبار النشر على Render أو الاتصال بمفتاح حقيقي؛ يجب اختبار الخادم بعد البناء قبل العرض.

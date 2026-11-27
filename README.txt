MOEDSH Announcement Center — نسخه ۲ (آماده اتصال به Supabase)

فایل‌ها:
- index.html: سایت خبری عمومی + پنل ورود مدیر و انتشار/حذف
- config.js: آدرس پروژه Supabase و کلید عمومی پروژه
- schema.sql: ساخت جدول و سیاست‌های دسترسی پایگاه داده
- manifest.json و sw.js: پایه نصب سایت به شکل PWA
- _headers: هدرهای امنیتی پایه Cloudflare Pages

راه‌اندازی:
۱) در Supabase یک پروژه جدید بساز.
۲) بخش SQL Editor را باز کن، محتوای schema.sql را اجرا کن.
۳) در Authentication > Users یک کاربر مدیر بساز (ایمیل و رمز عبور). در تنظیمات Authentication، ثبت‌نام عمومی کاربران (Allow new users to sign up) را غیرفعال کن.
۴) شناسه UUID کاربر مدیر را از Authentication > Users کپی کن و دستور INSERT نمونه انتهای schema.sql را با شناسه واقعی اجرا کن تا فقط همان حساب مدیر اختیار انتشار/حذف داشته باشد.\n۵) از Project Settings > API آدرس Project URL و کلید anon/public یا publishable را بردار.
۶) این دو مقدار را در config.js جایگزین YOUR_SUPABASE_PROJECT_URL و YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY کن.
۷) فایل‌های همین پوشه را در یک ZIP قرار بده یا پوشه را به Cloudflare Pages آپلود کن.
۸) پس از انتشار، باز کن و با حساب مدیر وارد شو.

امنیت:
- فقط کلید anon/publishable در config.js مجاز است.
- هرگز service_role/secret key را در سایت یا فایل عمومی قرار نده.
- انتشار و حذف با جدول admin_users و تابع is_moedsh_admin فقط برای UUIDهای صریحاً مجازشده امکان‌پذیر است. ثبت‌نام عمومی را نیز در Supabase غیرفعال کن.
- این نسخه ورود مدیر با Supabase Auth دارد؛ اما ثبت‌نام عمومی در UI وجود ندارد.
- برای ویرایش خبر، فعلاً حذف و انتشار دوباره انجام می‌شود.

اعلان‌ها:
- Service Worker پایه اضافه شده، اما Push واقعی هنوز فعال نیست. برای آن باید کلید VAPID، ذخیره subscription و یک تابع سروری امن اضافه شود.
- ارسال تلگرام نیز باید از تابع سروری انجام شود؛ توکن ربات را هرگز داخل index.html/config.js قرار نده.
- اعلان خودکار به گروه عادی WhatsApp از طریق این پروژه تضمین‌شدنی نیست؛ محدودیت‌های رسمی WhatsApp را باید جداگانه بررسی کرد.

نکته:
قبل از تنظیم Supabase و انتشار، سایت به پایگاه داده وصل نیست. بعد از تنظیم config.js و اجرای schema.sql خبرها بین همه بازدیدکنندگان همگام می‌شوند.

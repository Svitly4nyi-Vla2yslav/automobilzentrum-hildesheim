# Automobilzentrum Hildesheim — підключення Firebase

## Поточний стан AMZ
Проєкт `automobilzentrum-hildesheim`: Firestore `(default)` і Cloud Storage у `europe-west3` (Frankfurt). Google, Email/Password та Anonymous увімкнені. Правила Firestore і Storage опубліковані; персональний користувач має запис `staff/{uid}` з роллю `owner`. Налаштовано доступ Storage до Firestore для перевірки правил.

Робоча збірка Netlify отримує конфігурацію виключно із захищених налаштувань Project configuration → Environment variables (scope Builds, context Production). У Git зберігаються лише назви змінних без значень. За відсутності повної конфігурації production-збірка зупиниться. Preview-збірки та локальні браузерні тести не повинні працювати з реальною БД. Локальні браузерні тести ігнорують `.env.local` та змінні VITE під час виконання.

**Ще перевірити перед прийомом реальних даних:** CORS для приватних фото, реальний вхід власника, створення чернетки, завантаження та отримання фото, анонімна заявка з окремої сесії, правила в емуляторі, App Check, бюджетні сповіщення, резервне копіювання. Не відкривати загальний доступ до БД.

## 0. Що вже є
Сайт і адміністративний інтерфейс опубліковані через GitHub/Netlify. Перед підключенням можна відкрити `/admin`: у режимі без Firebase один пробіл в обох полях входу або кнопка «Demo öffnen» відкриває **ізольовану демонстрацію**. У ній лише вигадані тестові дані, зміни живуть у пам'яті вкладки та не надсилаються в бекенд. Перезавантаження скидає їх. Не вводити реальні персональні дані. Після підключення Firebase демонстраційний вхід вимикається.

Робочі дані зберігаються у Cloud Firestore, фотографії у Cloud Storage, персональний доступ — Firebase Authentication. Без Authentication неможливо безпечно відрізнити співробітника від стороннього відвідувача. Не змінювати Firebase Rules на загальнодоступні.

## 1. Створення проєкту
1. Відкрий https://console.firebase.google.com/ та увійди в Google-акаунт, який контролює компанія.
2. Натисни Create a project / Add project (якщо проєкт AMZ ще не існує).
3. Введи назву `Automobilzentrum Hildesheim`. Перевір унікальний Project ID; скопіюй його.
4. Google Analytics на цьому етапі можна не активувати. Заверши створення.
5. Якщо вже є проєкт AMZ, не створюй новий і не змінюй наявні дані.

## 2. Реєстрація Web App
1. Project overview → іконка Web `</>` → Register app.
2. Назва застосунку `AMZ Web`. Firebase Hosting вмикати не потрібно: сайт на Netlify.
3. Register app → вибрати SDK config / Config.
4. Скопіюй весь об'єкт `firebaseConfig`. Він містить публічні ідентифікатори конфігурації, а не адміністративний ключ.
5. Надішли мені Project ID, цей об'єкт і підтвердження, що це потрібний проєкт. Не надсилай пароль Google, ключ service account, private key, токен доступу чи пароль працівника.

## 3. Authentication
1. Build → Authentication → Get started → Sign-in method.
2. Увімкни Google (основний вхід), Email/Password (резервний вхід). Увімкни Anonymous: відвідувач надсилає заявку без реєстрації, внутрішня анонімна ідентичність обмежує доступ до власного завантаження.
3. Settings → Authorized domains: додай `automobilzentrum-hildesheim.netlify.app` і кінцевий домен компанії після його налаштування.
4. Новий співробітник заходить через Google на `/admin`. Для підтвердженого Google-акаунта створюється лише власний запис `staff/{uid}` із `role: pending`, email і часом запиту. До схвалення доступу до керування немає. Власник бачить сповіщення та розділ **Mitarbeiter**, натискає **Freigeben** (employee) або **Ablehnen**. Працівник повторно входить через Google. Власник може пізніше відкликати доступ (**Zugang entziehen**). Вхід Email/Password залишається резервним для вже схвалених акаунтів.
5. Власник (`owner`) створюється лише вручну через Firebase Console. Роль `owner` не можна призначати через сайт. Видалення та повторне створення користувача змінює UID: навіть за тією самою поштою роль зі старого документа не переноситься. Признач нову роль за актуальним UID; старий запис видаляй лише після перевірки. Нові заявки зберігають лише підтверджену email-адресу, час і статус. Сповіщення працюють у панелі власника, а не через SMS чи електронну пошту.

## 4. Cloud Firestore
1. Build → Firestore Database → Create database.
2. Обери стандартну базу даних `(default)` і Production mode. Для нових ресурсів — відповідний регіон ЄС, наприклад Frankfurt, якщо доступний; перевір регіон до створення.
3. У вкладці Data натисни Start collection. Collection ID: `staff`. Document ID: точний UID адміністратора з Authentication (не електронна пошта).
4. Поле `role`, тип string, значення `owner`. Для співробітника — `employee`. Налаштовувати через Firebase Console, не через публічний сайт.
5. Колекції `vehicles` і `inquiries` створяться автоматично при першому успішному записі. Не треба вручну копіювати тестові авто в робочий каталог.

## 5. Cloud Storage
1. Build → Storage. Для Cloud Storage потрібний тариф Blaze (pay-as-you-go) з платіжним акаунтом. Перевір умови, витрати та налаштуй бюджетні сповіщення; вони не є жорстким лімітом витрат.
2. Погодження платної активації — тільки власником. Для нового bucket перевір регіон ЄС та ім'я bucket. Збережи точний `storageBucket` з Web App config.
3. Фотографії каталогу: `vehicles/{vehicleId}/{photo}`. Фото заявок: `inquiryUploads/{uid}/{slot}`; приватні й доступні лише авторизованому персоналу. До 24 JPG/PNG/WebP/AVIF на автомобіль і до 8 на заявку, 5 MiB за файл.
4. PDF-експозе завантажується із сайту; воно генерується з поточних даних, а не зберігається як вхідний документ. Особисті документи, техпаспорти та інші PDF не слід завантажувати як публічні фото.

## 6. Правила безпеки
У репозиторії вже є `firebase.json`, `firestore.rules`, `storage.rules`, `firebase-cors.json`. Спочатку переконайся в правильному Project ID та зроби резервну копію наявних правил. Якщо працюєш через Firebase Console: Firestore → Rules і Storage → Rules, встав відповідний файл, перевір і Publish. Для Storage правила між сервісами потребують дозволу доступу до Firestore; підтверджуй лише для потрібного проєкту.

Або локально:
```bash
git clone https://github.com/Svitly4nyi-Vla2yslav/automobilzentrum-hildesheim.git
cd automobilzentrum-hildesheim
npm install
npx firebase-tools login
npx firebase-tools deploy --project YOUR_PROJECT_ID --only firestore:rules,storage
```
Команди виконує власник із відповідними дозволами. Не розгортай правила з тестового проєкту в інший проєкт. Для браузерних завантажень фото використай `firebase-cors.json` із доменом сайту:
```bash
gcloud storage buckets update gs://automobilzentrum-hildesheim.firebasestorage.app --cors-file=firebase-cors.json
```
Власнику потрібно авторизувати Google Cloud CLI. Підстав точну назву bucket, не Project ID.

## 7. Netlify
Реальні значення не зберігаються в `netlify.toml` чи `.env.example`. Імпортуй тільки VITE-змінні з локальної конфігурації, обери контекст Production і scope Builds, якщо доступний. Не імпортуй серверні паролі та приватні ключі в Vite.

Налаштування:
1. Відкрий Netlify → Automobilzentrum Hildesheim → Site configuration → Environment variables.
2. Add variable, Build scope, підстав значення з firebaseConfig:
```dotenv
VITE_DATA_MODE=firebase
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
```
3. Не коміть `.env.local`, приватні ключі або паролі. Локально використовуй `.env.local` за зразком `.env.example`.
4. Deploys → Trigger deploy / Deploy site. Змінні Vite підставляються під час збірки, тому потрібний новий deploy.

## 8. Перша перевірка
1. Відкрий https://automobilzentrum-hildesheim.netlify.app/admin та увійди персональною поштою і паролем.
2. Додай тестове авто зі статусом Entwurf. Перевір збереження, обладнання, ціну, фото, калькулятор та PDF.
3. Перевір доступ власника і співробітника; гість не бачить заявки чи приватні фото, не змінює транспортні засоби. Перевір із окремої інкогніто-сесії.
4. Спочатку використовуй тільки тестові дані. Перед прийманням реальних клієнтських заявок налаштуй App Check, обмеження зловживань/витрат, резервне копіювання, політику зберігання/видалення та перевір правила в емуляторі. Застосуй захист завантаження і перевірку зображень на сервері, перш ніж приймати реальні файли без обмежень.
5. Статус Verfügbar показує авто в каталозі; Entwurf, Reserviert, Verkauft приховують його. Для внесених підказками комплектацій перевір фактичні характеристики конкретного автомобіля. Довідник локальний, не ліцензована база виробника.
6. В продакшені використовуй реальні фото. Підтверджені умови банку/лізингу надає дилер; калькулятор використовує лише орієнтовні значення. Mobile.de, AutoScout24 та Kleinanzeigen ще потребують своїх партнерських API й доступів.

## Що надати мені
- Project ID, повний об'єкт firebaseConfig.
- Підтвердження, що Firestore, Email/Password, Anonymous і Storage створені та правила опубліковані.
- Email, який ти вибрав для входу, та UID користувача (не пароль).
- Підтвердження, що Netlify отримав змінні середовища та успішно зібрав сайт.
- Якщо хочеш, щоб я виконав кроки за тебе, потрібен авторизований доступ до Firebase Console та Netlify із потрібними дозволами; не надсилай секрети.

Офіційні інструкції:
- https://firebase.google.com/docs/web/setup
- https://firebase.google.com/docs/auth/web/password-auth
- https://firebase.google.com/docs/auth/web/anonymous-auth
- https://firebase.google.com/docs/firestore/security/get-started
- https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024

## 9. Як запустити вже зареєстрований AMZ-проєкт у VS Code

У корені репозиторію відкрий Terminal (PowerShell у Windows):

```powershell
git pull --ff-only
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Команда Copy-Item призначена лише для першого запуску, якщо `.env.local` ще не існує. В іншому разі збережи його та додай відсутні VITE_FIREBASE-змінні із прикладу вручну.

Web App вже зареєстрований під Project ID `automobilzentrum-hildesheim`, а `.firebaserc` вказує саме на цей проєкт. У прикладі наведено лише порожні поля. Заповни `.env.local` значеннями з Firebase Console → Project settings → Your apps → SDK configuration і встанови `VITE_DATA_MODE=firebase`. Локальний файл `.env.local` і `.env` ігноруються Git. VITE-змінні при збірці потрапляють у браузерний JavaScript; ніколи не додавай до них справжні серверні секрети.

Для Firebase CLI з авторизованого акаунта можна явно обрати проєкт:

```powershell
npx firebase-tools login
npx firebase-tools use automobilzentrum-hildesheim
```

Netlify залишається хостингом публічного сайту. Production потребує налаштованих змінних Netlify; перед реальним запуском потрібна фінальна перевірка. Firebase Hosting не потрібен.

Не вводь реальні дані клієнтів, доки не перевірено авторизацію, завантаження та приватність заявок, протидію зловживанням, CORS і резервне копіювання.

## 10. Захист від випадкового коміту конфігурації

Виконай один раз у локальному репозиторії:

```bash
git config core.hooksPath .githooks
```

Перед комітом hook запускає `npm run check:secrets` і перевіряє індекс Git, не виводячи значень ключів. Команду можна запускати і вручну. Якщо раніше ключ уже був у коміті, видалення з актуальних файлів не видаляє історію: заміни ключ, перевір нову збірку, відклич старий ключ та лише після цього закрий alert як revoked. Перевір API restrictions у Google Cloud і активність/квоти. Не переписуй історію без узгодження.

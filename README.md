# MediSlot Clinic Appointment Booking System

MediSlot is an exam project built with React (Vite), Express.js, MongoDB and Mongoose.

## Run the frontend

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Set `VITE_API_URL=http://localhost:5000/api/v1` in `.env`.

## Run the backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm start
```

The backend runs with `node server.js` or `npm start`. The `backend/.env` file is local and ignored by Git; never commit it or share its contents.

## MongoDB Atlas setup

1. Sign in to MongoDB Atlas and create a free database deployment (cluster).
2. In **Database Access**, create a database user and save its password somewhere private. This is separate from your Atlas website login.
3. In **Network Access**, add your current computer's public IP address. Avoid `0.0.0.0/0` except as a brief, intentional development-only workaround.
4. Open **Connect → Drivers**, select Node.js, and copy the connection string.
5. In VS Code, open `backend/.env` (create it by running `Copy-Item .env.example .env` from the `backend` directory). Replace the URI placeholders with the database username, password and Atlas cluster host. Keep `/MediSlot` as the database name, matching the current Atlas data. If the password contains reserved URL characters, percent-encode them.
6. Set `JWT_SECRET` to a long, random value. Keep both values only in `backend/.env`; never put real credentials in `.env.example`, source files, screenshots, GitHub, or chat.
7. Start the server from the `backend` directory using `npm start`. Check the VS Code terminal for `[MongoDB] connected`. If Atlas rejects the connection, verify the database username/password, cluster hostname and IP access list.

For example, the URI shape in `backend/.env` is `mongodb+srv://DB_USER:URL_ENCODED_PASSWORD@cluster-name.xxxxx.mongodb.net/medislot?retryWrites=true&w=majority&appName=MediSlot`; use the actual URI Atlas gives you, not this example. The example file in the repo contains placeholders only.

Seed the three required doctors:

```powershell
npm run seed
```

Run this from `backend` after the Atlas connection works. It clears and recreates the Doctor collection, so don't run it after adding doctor records you need to keep.

To test the doctor role, register a test user, then change that test user's `role` to `doctor` in Atlas Data Explorer. Registration intentionally always creates patients.

## Test APIs in VS Code with Thunder Client

Install the **Thunder Client** extension in VS Code and make requests to `http://localhost:5000/api/v1`. Keep the backend running in one terminal and create a second VS Code terminal for frontend or other commands.

1. `POST /auth/register`, JSON body:
   ```json
   { "name": "Test Patient", "email": "patient@example.com", "password": "ExamPass123!", "phone": "9876543210" }
   ```
2. `POST /auth/login` with the same email and password. Copy the returned `token` into the `Authorization: Bearer <token>` header for protected patient requests.
3. `GET /doctors` is public. Read a doctor's `_id` and try twice; check the response `X-Cache` header for `MISS` then `HIT`.
4. `POST /appointments` with the patient token and body:
   ```json
   { "doctorId": "<doctor _id>", "date": "2027-01-15", "timeSlot": "09:00", "visitType": "in-person" }
   ```
   Repeat for the same doctor/date/slot to verify the `409` conflict. A successful response is `201`; save the appointment `_id`.
5. `GET /appointments/my` with the patient token, then `PATCH /appointments/<appointment _id>/cancel` with that token to cancel a booked appointment.
6. To test doctor-only endpoints, log in using a test account whose role you changed to `doctor` in Atlas, and use its token for `PATCH /doctors/<doctor _id>` or `PATCH /appointments/<appointment _id>/status`.

Thunder Client saves request definitions inside VS Code. Do not save real passwords or bearer tokens in a collection that you plan to commit or share. Seed doctor data first if `GET /doctors` returns an empty list.

## Create the GitHub repository and push from VS Code

Create a **public** empty repository on GitHub named exactly `itue301-exam-[roll-number]-[batch]`, replacing the bracketed parts with your own details (for example `itue301-exam-24it045-A`). Do not initialize it with a README, license or `.gitignore`, because this project already has files for those.

In VS Code, open this project folder (`E:\AWF Practical Exam`), open **Terminal → New Terminal**, and run the following commands there. Replace the URL with the HTTPS URL for the repository you just created.

```powershell
git init -b main
git status --short
git add .
git status
git commit -m "Build MediSlot appointment booking app"
git remote add origin https://github.com/YOUR-USERNAME/itue301-exam-YOUR-ROLL-BATCH.git
git push -u origin main
```

Check `git status` before committing: it must not list `.env`, `node_modules`, or the placeholder report PDF. The root `.gitignore` excludes these. If GitHub asks to authenticate, follow VS Code's sign-in/browser prompt; never put a personal access token in a command or source file. Future changes can be saved with `git add .`, `git commit -m "Describe your change"`, and `git push`.

To get the final commit SHA for submission, run `git rev-parse HEAD` in the same VS Code terminal.

## Richardson Maturity Model

This API reaches Richardson Maturity Model level 2. It uses resource-oriented URLs, HTTP methods and status codes, plus JWT-authenticated operations; it is not at level 3 because it does not provide Hypermedia controls in responses.

## Lazy-loading bundle evidence

Record the real numbers from `npm run build` here.

| Build | Main JS bundle |
|---|---:|
| Before lazy loading | ___ KB |
| After lazy loading | ___ KB |

The production build should show a separate chunk containing `DoctorPanel`, for example `DoctorPanel-[hash].js`.

## Cache response-time evidence

After warming/invalidation as needed, run six requests to `GET /api/v1/doctors` in Postman and record the actual values.

| Request | X-Cache | Response time |
|---|---|---:|
| MISS 1 | MISS | ___ ms |
| MISS 2 | MISS | ___ ms |
| MISS 3 | MISS | ___ ms |
| HIT 1 | HIT | ___ ms |
| HIT 2 | HIT | ___ ms |
| HIT 3 | HIT | ___ ms |

MISS average: ___ ms. HIT average: ___ ms.

Interpretation: cache hits should normally have lower response times because they avoid a MongoDB query.

## Asynchronous reminder evidence

The appointment POST emits `appointment-booked` and does not wait for the listener. The listener starts the 2-second simulation and logs its completion later.

Example console order:

```text
[POST] [/api/v1/appointments] [201] [xx ms]
[REMINDER] start 2026-... MS...
[REMINDER] done 2026-... MS...
```

The reminder listener is loaded once in `server.js`.

## Scaling analysis

With three backend instances, each `node-cache` is local and can become stale; replace it with Redis for shared caching and invalidation. The in-process EventEmitter is also local, so use a shared broker or durable queue with a worker for reminders. The check-then-insert slot clash can race across instances; use an atomic slot reservation keyed by doctor, UTC date and time, and release it on cancellation so the slot can be booked again. Keep API instances stateless by storing shared state in MongoDB/Redis or a message broker, not process memory.

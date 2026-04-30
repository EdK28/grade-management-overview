# GradeMaster — Student Grade Management System

A full-stack web app for tracking student quiz grades, built with React, Express, and MongoDB.

---

## Prerequisites

Make sure you have these installed before starting:

- [Node.js](https://nodejs.org/) (v16 or higher)
- [MongoDB](https://www.mongodb.com/try/download/community) (Community Edition)
- [npm](https://www.npmjs.com/) (comes with Node.js)

---

## Project Structure

```
your-project/
├── server.js         ← Express backend
├── .env              ← Environment variables (you create this)
├── package.json      ← Backend dependencies
└── client/           ← React frontend
    ├── package.json
    └── src/
        └── App.js
```

---

## Setup Instructions

### Step 1 — Clone or create the project folder

```bash
mkdir grademaster
cd grademaster
```

### Step 2 — Install backend dependencies

```bash
npm install express mongoose cors dotenv
```

### Step 3 — Create the `.env` file

In the root project folder, create a file named exactly `.env` and paste this inside:

```
MONGO_URI=mongodb://localhost:27017/gradedb
```

> MongoDB will automatically create the `gradedb` database the first time data is saved.

### Step 4 — Set up the React frontend

```bash
npx create-react-app client
cd client
npm install axios
```

### Step 5 — Add the proxy to `client/package.json`

Open `client/package.json` and add this line before `"eslintConfig"`:

```json
"proxy": "http://localhost:5000",
```

It should look like this:

```json
{
  "name": "client",
  "version": "0.1.0",
  "scripts": { ... },
  "proxy": "http://localhost:5000",
  "eslintConfig": { ... },
  "browserslist": { ... }
}
```

### Step 6 — Replace `client/src/App.js`

Copy the provided `App.js` file into `client/src/App.js`, replacing the default one.

---

## Running the App

You need **two terminals open at the same time.**

### Terminal 1 — Start MongoDB

```bash
mongod
```

> If MongoDB is installed as a background service, it may already be running — skip this step if Terminal 2 connects successfully.

### Terminal 2 — Start the Express backend

Run this from the **root project folder**:

```bash
node server.js
```

You should see:
```
🚀 Server running on port 5000
✅ MongoDB connected
```

### Terminal 3 — Start the React frontend

Run this from inside the **client folder**:

```bash
cd client
npm start
```

---

## Viewing the App

| What | URL |
|---|---|
| React frontend | http://localhost:3000 |
| Express API | http://localhost:5000/api/grades |

---

## API Endpoints

Use Postman or any REST client to test the backend directly.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/grades` | Get all grades + stats |
| GET | `/api/grades/:id` | Get a single grade by ID |
| POST | `/api/grades` | Add a new grade |
| PUT | `/api/grades/:id` | Update a grade |
| DELETE | `/api/grades/:id` | Delete a grade |
| GET | `/api/grades/filter/failed` | Get all students below 50% |
| GET | `/api/stats` | Get class statistics |

### Example POST body (JSON)

```json
{
  "studentName": "John Doe",
  "topic": "Mathematics",
  "quizName": "Quiz 1",
  "score": 75,
  "totalMarks": 100
}
```

> To use an ID endpoint, replace `:id` with the actual `_id` value from a grade record.
> Example: `GET http://localhost:5000/api/grades/69f2abde117b4aabd4615634`

---

## Troubleshooting

**Postman or the app can't connect to the API**
- Make sure `node server.js` is still running in the terminal
- Make sure MongoDB is running (`mongod`)
- Check the URL is `http://localhost:5000` (no trailing slash)

**React changes not showing after editing `package.json`**
- Stop the React server (`Ctrl + C`) and run `npm start` again

**MongoDB connection error**
- Check your `.env` file is in the root folder (not inside `/client`)
- Make sure the file is named exactly `.env` with no extra extension

---

## Security Note

Never commit your `.env` file to GitHub. Add it to `.gitignore`:

```bash
echo ".env" >> .gitignore
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Axios |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Dev Tools | dotenv, cors |

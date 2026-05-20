# Project Management Tool (Task 3)

Black & white collaborative board — Trello-style projects with auth, task cards, comments, and WebSocket real-time updates.

## Features

- User authentication (register / login)
- Create **group projects** with multiple members
- **Kanban board** — To Do · In Progress · Done
- **Assign tasks** to team members
- **Comments** on tasks
- **Real-time** updates via Socket.io (live dot on board)

## Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Express.js + MongoDB + Socket.io

## Run

```bash
cd intern-projects/project-management-tool/server
npm install
npm start
```

Open: **http://localhost:3001**

> Uses port **3001** so it can run alongside Momento (3000).

## Pages

| Page | URL |
|------|-----|
| Login | `/index.html` |
| Projects | `/dashboard.html` |
| Kanban board | `/board.html?id=PROJECT_ID` |
| Activity feed | `/activity.html` |
| Notifications | `/notifications.html` |
| Team management | `/team.html` |
| Reports | `/reports.html` |
| Settings | `/settings.html` |

## API

- `POST /api/auth/register` · `POST /api/auth/login`
- `GET /api/projects?userId=` · `POST /api/projects`
- `GET /api/tasks/project/:id` · `POST /api/tasks` · `PUT /api/tasks/:id`
- `GET /api/comments/task/:id` · `POST /api/comments`
- `GET /api/activity` · `GET /api/notifications` · `PUT /api/notifications/read-all`
- `GET /api/tasks/stats/:userId`

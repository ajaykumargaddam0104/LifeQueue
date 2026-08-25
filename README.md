# LifeQueue

LifeQueue is a smart digital queue management system that allows customers to join and track queues online instead of waiting in physical lines.

The system provides separate workflows for **Customers, Staff, and Administrators**.

---

## Project Overview

Traditional queue systems require customers to physically stand in line and wait for their turn.

LifeQueue provides a digital queue management platform where customers can:

- Find available services
- Search for required services
- View queue details
- Join a queue online
- Receive a token number
- Track their queue position
- Monitor the currently serving token
- View estimated waiting time
- View their joined queues
- Receive turn notifications

Staff members can manage assigned queues and serve customers efficiently.

Administrators can monitor the overall queue management system and manage users, queues, and staff assignments.

---

## Problem Statement

In hospitals, banks, government offices, service centers, and other organizations, customers often spend significant amounts of time waiting in physical queues.

This can lead to:

- Long waiting times
- Crowded service areas
- Poor customer experience
- Difficulty managing queues
- Lack of real-time queue information
- Inefficient queue handling

LifeQueue provides a digital solution that reduces unnecessary physical waiting and improves queue management.

---

## Proposed Solution

LifeQueue converts traditional physical queues into digital queues.

Instead of physically standing in a line, customers can:

1. Open LifeQueue
2. Search for a required service
3. Select an available queue
4. Join the queue online
5. Receive a token number
6. Track their queue position
7. Monitor the currently serving token
8. Visit the service location when their turn approaches

This helps customers save time while allowing staff members to manage queues more efficiently.

---

## Key Features

### Customer Features

- Customer registration
- Customer login
- Search available services
- Browse available queues
- View queue details
- Join a queue digitally
- Receive a unique token number
- Track waiting position
- View estimated waiting time
- View currently serving token
- View joined queues
- Receive turn notifications
- Logout functionality

---

### Staff Features

- Staff authentication
- Staff login
- Staff dashboard
- View assigned queues
- Create queues
- Select and manage queues
- View waiting customers
- View currently serving customer
- Monitor current token
- Call the next customer
- Manage queue tokens
- Refresh queue information
- Monitor queue status

---

### Admin Features

- Admin authentication
- Admin login
- Admin dashboard
- View total queues
- View active queues
- Monitor waiting customers
- Monitor currently serving customers
- View all queues
- View queue assignments
- Monitor staff assignments
- Manage users and staff
- Monitor overall system activity

---

## System Architecture

```text
                         +----------------------+
                         |      Customer        |
                         |      Browser         |
                         +----------+-----------+
                                    |
                                    | HTTP / REST API
                                    v
                         +----------------------+
                         |    React Frontend    |
                         |       + Vite         |
                         +----------+-----------+
                                    |
                                    | API Requests
                                    v
                         +----------------------+
                         |    Node.js Backend   |
                         |       Express        |
                         +----------+-----------+
                                    |
                                    | Database Queries
                                    v
                         +----------------------+
                         |        SQLite        |
                         |    better-sqlite3    |
                         +----------------------+

              +-------------------+-------------------+
              |                                       |
              v                                       v
       +-------------+                         +-------------+
       |    Staff    |                         |    Admin    |
       |   Dashboard |                         |  Dashboard  |
       +------+------+                         +------+------+
              |                                       |
              +-------------------+-------------------+
                                  |
                                  v
                         Express Backend
```

---

## Application Workflow

### Customer Workflow

```text
Customer
   |
   v
Open LifeQueue
   |
   v
Register / Login
   |
   v
Search for a Service
   |
   v
Select Queue
   |
   v
View Queue Details
   |
   v
Join Queue
   |
   v
Receive Token
   |
   v
Track Queue Position
   |
   v
Monitor Current Token
   |
   v
Customer's Turn
   |
   v
Receive Service
```

---

### Staff Workflow

```text
Staff
   |
   v
Staff Login
   |
   v
Staff Dashboard
   |
   v
View Assigned Queues
   |
   v
Select Queue
   |
   v
View Waiting Customers
   |
   v
Call Next Token
   |
   v
Customer is Served
   |
   v
Queue Status Updated
```

---

### Admin Workflow

```text
Admin
   |
   v
Admin Login
   |
   v
Admin Dashboard
   |
   v
Monitor System
   |
   +----> View Users
   |
   +----> View Queues
   |
   +----> Monitor Staff
   |
   +----> Monitor Queue Activity
   |
   v
Manage LifeQueue System
```

---

## Technology Stack

### Frontend

- React.js
- Vite
- JavaScript
- HTML5
- CSS3
- React Router

### Backend

- Node.js
- Express.js
- REST APIs
- bcrypt
- CORS

### Database

- SQLite
- better-sqlite3

### Development Tools

- Visual Studio Code
- Git
- GitHub
- PowerShell

### Deployment

- Vercel for frontend deployment
- Render for backend deployment

---

## Project Structure

```text
LifeQueue/
|
+-- backend/
|   |
|   +-- database.js
|   +-- server.js
|   +-- admin-routes.js
|   +-- create-admin.js
|   +-- create-staff.js
|   +-- add-queues.js
|   +-- package.json
|   +-- package-lock.json
|   +-- test/
|       +-- server.test.js
|
+-- frontend/
|   |
|   +-- public/
|   |
|   +-- src/
|       |
|       +-- components/
|       |   +-- TurnNotification.jsx
|       |
|       +-- pages/
|       |   +-- Home.jsx
|       |   +-- Login.jsx
|       |   +-- Register.jsx
|       |   +-- Search.jsx
|       |   +-- QueueDetails.jsx
|       |   +-- MyQueues.jsx
|       |   +-- StaffLogin.jsx
|       |   +-- StaffDashboard.jsx
|       |   +-- AdminLogin.jsx
|       |   +-- AdminDashboard.jsx
|       |   +-- Analytics.jsx
|       |   +-- Profile.jsx
|       |
|       +-- App.jsx
|       +-- api.js
|       +-- auth.js
|       +-- App.css
|       +-- index.css
|       +-- main.jsx
|       +-- theme.js
|       |
|   +-- package.json
|   +-- package-lock.json
|
+-- .gitignore
+-- README.md
+-- render.yaml
```

---

## API Architecture

LifeQueue follows a REST-based API architecture for communication between the React frontend and Node.js backend.

### Main API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend and database status |
| GET | `/api/queues` | Get all available queues |
| GET | `/api/queues/:id` | Get queue details |
| POST | `/api/queues/:id/join` | Join a queue |
| GET | `/api/queues/:id/entries` | Get queue entries |
| GET | `/api/queues/:id/serving` | Get currently serving token |
| POST | `/api/queues/:id/next` | Call the next customer |
| GET | `/api/my-queues` | Get customer's joined queues |
| POST | `/api/login` | Customer login |
| POST | `/api/register` | Customer registration |
| POST | `/api/staff-login` | Staff login |
| GET | `/api/staff/queues` | Get queues assigned to staff |

Additional administrative APIs are implemented for the admin dashboard and system management.

---

## Queue Management

Each queue contains information such as:

- Queue ID
- Organization / service name
- Service type
- Number of people waiting
- Estimated waiting time
- Current serving token
- Next token
- Assigned staff member
- Queue creation information

Example services supported by the project include:

- Hospital services
- Banking services
- RTO services
- Service center / repair services

---

## Database

LifeQueue uses **SQLite** with **better-sqlite3** for database management.

The database stores information related to:

- Users
- Customers
- Staff
- Administrators
- Queues
- Queue entries
- Queue assignments

The local SQLite database file is excluded from Git using `.gitignore`.

---

## Authentication

LifeQueue provides separate authentication workflows for:

- Customers
- Staff
- Administrators

Passwords are handled using **bcrypt password hashing**.

The application also maintains role-based access for different types of users.

---

## Testing

The project was tested using both the frontend application and backend API endpoints.

Backend health was verified using:

```powershell
Invoke-RestMethod "http://localhost:5000/api/health"
```

Queue information was verified using:

```powershell
Invoke-RestMethod "http://localhost:5000/api/queues"
```

Staff queue access was verified using:

```powershell
Invoke-RestMethod "http://localhost:5000/api/staff/queues?userId=2"
```

Queue entries were also tested using:

```powershell
Invoke-RestMethod "http://localhost:5000/api/queues/1/entries"
```

The complete LifeQueue workflow was tested end-to-end, including customer, staff, and administrator functionality.

---

## Deployment

The LifeQueue project is deployed using:

### Frontend

The React frontend is deployed using **Vercel**.

### Backend

The Node.js and Express backend is deployed using **Render**.

The frontend communicates with the deployed backend through REST APIs.

---

## Environment Variables

Environment-specific configuration is stored using environment variables.

Example frontend environment configuration:

```text
VITE_API_URL=your_backend_url
```

Example backend environment configuration:

```text
PORT=5000
```

Sensitive environment files such as `.env` are excluded from Git.

---

## Git and GitHub

The project source code is maintained using Git and hosted on GitHub.

The repository contains:

- Frontend source code
- Backend source code
- Database configuration
- API implementation
- Authentication logic
- Project documentation
- Deployment configuration

Generated files, environment secrets, and local database files are excluded using `.gitignore`.

---

## Project Benefits

LifeQueue provides benefits for both customers and service providers.

### For Customers

- Reduces physical waiting
- Saves time
- Provides real-time queue information
- Allows customers to track their position
- Provides digital token management
- Improves overall service experience

### For Staff

- Simplifies queue management
- Provides visibility into waiting customers
- Makes token management easier
- Helps staff serve customers systematically

### For Administrators

- Provides centralized queue monitoring
- Allows monitoring of staff assignments
- Provides visibility into overall system activity
- Helps manage users and queues

---

## Use Cases

LifeQueue can be used in organizations where customers normally need to wait in physical queues.

Potential use cases include:

- Hospitals
- Clinics
- Banks
- Government offices
- RTO offices
- Service centers
- Repair centers
- Customer support centers
- Educational institutions
- Other appointment or queue-based services

---

## Future Enhancements

Possible future improvements include:

- SMS notifications
- WhatsApp notifications
- Push notifications
- Advanced analytics
- Appointment scheduling
- Multiple branch support
- Real-time WebSocket updates
- QR-code based queue joining
- Improved mobile responsiveness
- Queue history and reporting
- Advanced role-based permissions
- Cloud database support
- Improved security and session management

---

## Project Status

**Status: Completed**

The LifeQueue application has been tested end-to-end and the main customer, staff, and administrator workflows are functional.

The project has been deployed with:

- React frontend
- Node.js / Express backend
- SQLite database
- REST API communication
- Customer authentication
- Staff authentication
- Admin authentication
- Digital queue management
- Token management
- Queue monitoring

---

## Author

**Gaddam Ajay Kumar**

B.Tech – Computer Science and Engineering  
Specialization: Artificial Intelligence and Machine Learning

Narsimha Reddy Engineering College

---

## License

This project was developed as an academic/internship project for demonstrating a digital queue management system.
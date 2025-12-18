# Medical Store Inventory & Billing System

A production-grade, cloud-based web application for medical store inventory and billing management, designed for urban pharmacy stores.

## Features

- 🔐 **Multi-tenant Architecture** - Each medical store operates as an isolated tenant
- 💊 **Inventory Management** - Complete CRUD operations with barcode support
- 💸 **Fast Billing System** - Optimized for speed with barcode scanning
- 📊 **Reports & Analytics** - Sales reports, top/least selling medicines
- ⚠️ **Alerts** - Expiry alerts (30/15/7 days) and low stock warnings
- 📄 **PDF Invoices** - Generate and download invoices
- 🔒 **Role-Based Access** - ADMIN, MANAGER, and PHARMACIST roles
- ☁️ **Cloud-Ready** - Designed for cloud deployment

## Tech Stack

### Backend
- Java 21+
- Spring Boot 3.2.0
- Spring Security (JWT)
- Spring Data JPA (Hibernate)
- PostgreSQL
- Flyway (Database Migrations)
- Lombok
- Maven
- iText7 (PDF Generation)

### Frontend
- React 18
- TypeScript
- Vite
- Tailwind CSS
- React Query
- Axios
- React Router

## Prerequisites

- Java 21 or higher
- Maven 3.6+
- Node.js 18+ and npm
- PostgreSQL 15+
- Docker (optional, for containerized deployment)

## Quick Start

### Using Docker Compose (Recommended)

1. Clone the repository:
```bash
git clone <repository-url>
cd MedicalStore
```

2. Start the services:
```bash
docker-compose up -d
```

3. Backend will be available at `http://localhost:8080`
4. Frontend needs to be started separately (see Frontend Setup)

### Manual Setup

#### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Configure database in `src/main/resources/application.yml`:
```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/medicalstore
    username: postgres
    password: postgres
```

3. Set JWT secret (or use environment variable):
```yaml
jwt:
  secret: your-256-bit-secret-key-change-in-production-minimum-32-characters
```

4. Build and run:
```bash
mvn clean install
mvn spring-boot:run
```

The backend will start on `http://localhost:8080`

#### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Configure API endpoint in `src/api/client.ts` (default: `http://localhost:8080/api`)

4. Start development server:
```bash
npm run dev
```

The frontend will start on `http://localhost:5173`

## Database Setup

The application uses Flyway for database migrations. On first startup, Flyway will automatically:
1. Create the database schema
2. Set up all required tables and indexes

No manual database setup is required.

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/stores/register` - Register new store and admin user

### Medicines
- `GET /api/medicines` - List all medicines (paginated)
- `GET /api/medicines/{id}` - Get medicine by ID
- `GET /api/medicines/barcode/{barcode}` - Get medicine by barcode
- `GET /api/medicines/search?q={term}` - Search medicines
- `POST /api/medicines` - Create new medicine
- `PUT /api/medicines/{id}` - Update medicine
- `DELETE /api/medicines/{id}` - Delete medicine
- `GET /api/medicines/expiring?days={n}` - Get expiring medicines
- `GET /api/medicines/low-stock?threshold={n}` - Get low stock medicines

### Billing
- `POST /api/bills` - Create new bill
- `GET /api/bills` - List all bills (paginated)
- `GET /api/bills/{id}` - Get bill by ID
- `GET /api/bills/{id}/pdf` - Download bill PDF

### Reports
- `GET /api/reports/dashboard` - Get dashboard statistics
- `GET /api/reports/sales?startDate={date}&endDate={date}` - Get sales report
- `GET /api/reports/top-selling?startDate={date}&endDate={date}&limit={n}` - Top selling medicines
- `GET /api/reports/least-selling?startDate={date}&endDate={date}&limit={n}` - Least selling medicines

## User Roles

- **ADMIN** - Full access to all features
- **MANAGER** - Inventory management, billing, and reports
- **PHARMACIST** - Billing and limited inventory access

## Multi-Tenancy

The system is designed with multi-tenancy in mind:
- Each store is completely isolated
- All data is filtered by `store_id` at the repository level
- JWT tokens include store context
- No cross-store data access is possible

## Security

- Passwords are hashed using BCrypt
- JWT tokens for authentication
- Role-based authorization
- HTTPS recommended for production
- CORS configured for frontend access

## Development

### Backend
```bash
cd backend
mvn clean install
mvn spring-boot:run
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Running Tests
```bash
# Backend
cd backend
mvn test

# Frontend
cd frontend
npm test
```

## Production Deployment

### Environment Variables

**Backend:**
- `DATABASE_URL` - PostgreSQL connection string
- `DATABASE_USERNAME` - Database username
- `DATABASE_PASSWORD` - Database password
- `JWT_SECRET` - Secret key for JWT (minimum 32 characters)
- `PORT` - Server port (default: 8080)

**Frontend:**
- Configure API endpoint in production build
- Set `VITE_API_URL` environment variable

### Build for Production

**Backend:**
```bash
cd backend
mvn clean package -DskipTests
java -jar target/medical-store-api-1.0.0.jar
```

**Frontend:**
```bash
cd frontend
npm run build
# Deploy the 'dist' folder to your web server
```

## Project Structure

```
MedicalStore/
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/medicalstore/
│   │   │   │   ├── controller/     # REST controllers
│   │   │   │   ├── service/        # Business logic
│   │   │   │   ├── repository/     # Data access
│   │   │   │   ├── entity/         # JPA entities
│   │   │   │   ├── dto/            # Data transfer objects
│   │   │   │   ├── security/       # Security configuration
│   │   │   │   └── exception/      # Exception handling
│   │   │   └── resources/
│   │   │       ├── application.yml
│   │   │       └── db/migration/   # Flyway migrations
│   │   └── test/
│   └── pom.xml
├── frontend/
│   ├── src/
│   │   ├── api/          # API client
│   │   ├── components/   # React components
│   │   ├── contexts/     # React contexts
│   │   ├── pages/        # Page components
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
├── docker-compose.yml
└── README.md
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

This project is proprietary software. All rights reserved.

## Support

For issues and questions, please contact the development team.

---

**Built with ❤️ for modern pharmacy stores**


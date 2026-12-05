# Jal-Ahar Water Quality REST API

Node.js + Express + Mongoose REST API for managing water-quality sensor/prototype records in MongoDB, complete with filtering, pagination, bulk seeding, summary statistics, and BIS (IS 10500:2012) / WHO threshold evaluation.

## Document Schema

```json
{
  "_id": "6b145d3130d1fff813449b98",
  "pH": 7.68,
  "Turbidity": 0.15,
  "TDS": 734.48,
  "Temperature": 24.65,
  "EC": 1350.0,
  "Iron": 0.62,
  "Copper": 0.3082,
  "Hardness": 450.0,
  "Chloride": 245.0,
  "Arsenic": 0.0428,
  "record_id": "d3aed2ee2cf9637286c7b8ee",
  "dataset_type": "prototype_dummy"
}
```

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env` file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
3. Configure your MongoDB connection in `.env`:
   - `MONGODB_URI`: Your MongoDB or MongoDB Atlas connection string.
   - `MONGODB_DB_NAME` *(optional)*: Database name if not included in `MONGODB_URI`.
   - `MONGODB_COLLECTION`: Collection name (defaults to `water_records` — set this to your existing collection name if your data is already stored in MongoDB).
4. Start the server:
   ```bash
   npm run dev   # development with watch mode
   npm start     # production
   ```

## Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Server and MongoDB connection health |
| `GET` | `/api/records` | List records with filtering, sorting, and pagination |
| `GET` | `/api/records/:id` | Get a single record by MongoDB `_id` or `record_id` |
| `POST` | `/api/records` | Create a single water quality record |
| `PUT` | `/api/records/:id` | Full update of a record (requires all 10 numeric fields) |
| `PATCH` | `/api/records/:id` | Partial update of a record |
| `DELETE` | `/api/records/:id` | Delete a record by `_id` or `record_id` |
| `POST` | `/api/records/bulk` | Bulk insert up to 1000 records (`[...]` or `{ records: [...] }`) |
| `POST` | `/api/records/seed` | Seed `prototype_dummy` sample records (skips existing `record_id`s) |
| `GET` | `/api/records/alerts` | List records exceeding BIS/WHO thresholds (`?severity=all\|warning\|critical`) |
| `GET` | `/api/records/stats` | Aggregated min/max/avg per parameter, dataset counts, and compliance summary |
| `GET` | `/api/records/thresholds` | View the configured BIS/WHO water quality thresholds |

### Filtering & Pagination Query Parameters (`GET /api/records`)

- `dataset_type`: Exact match or comma-separated list (e.g., `?dataset_type=prototype_dummy,field_sensor`)
- `record_id`: Exact `record_id` match
- `<Parameter>_min` / `<Parameter>_max`: Numeric range filters (case-insensitive parameter names, e.g., `?pH_min=6.5&pH_max=8.5&TDS_max=500&Arsenic_min=0.01`)
- `page` (default `1`), `limit` (default `20`, max `100`)
- `sortBy` (e.g., `_id`, `Arsenic`, `TDS`, `pH`, `createdAt`), `sortOrder` (`asc` | `desc`, default `desc`)
- `includeQuality=true`: Attach BIS/WHO quality evaluation to each item in list responses

### Example Request

```bash
curl -X POST http://localhost:3000/api/records \
  -H "Content-Type: application/json" \
  -d '{
    "pH": 7.68,
    "Turbidity": 0.15,
    "TDS": 734.48,
    "Temperature": 24.65,
    "EC": 1350.0,
    "Iron": 0.62,
    "Copper": 0.3082,
    "Hardness": 450.0,
    "Chloride": 245.0,
    "Arsenic": 0.0428,
    "record_id": "d3aed2ee2cf9637286c7b8ee",
    "dataset_type": "prototype_dummy"
  }'
```


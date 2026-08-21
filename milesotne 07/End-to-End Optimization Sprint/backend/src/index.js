const express = require('express');
const cors = require('cors');
const compression = require('compression');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

app.use(compression());
app.use(cors());
app.use(express.json());

app.get('/api/missions', async (req, res) => {
  const requestedPage = Number.parseInt(req.query.page, 10);
  const requestedLimit = Number.parseInt(req.query.limit, 10);
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const limit = Number.isFinite(requestedLimit) && requestedLimit > 0
    ? Math.min(requestedLimit, 200)
    : 20;
  const skip = (page - 1) * limit;

  try {
    // The window count keeps pagination metadata in the same SQL round trip
    // as the selected list fields, avoiding both N+1 queries and a count query.
    const rows = await prisma.$queryRaw`
      SELECT
        id,
        name,
        launchDate,
        rocket,
        COUNT(*) OVER () AS total_count
      FROM "Mission"
      ORDER BY launchDate DESC, id DESC
      LIMIT ${limit} OFFSET ${skip}
    `;

    const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
    const data = rows.map(({ total_count: _totalCount, ...mission }) => mission);
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    console.log('Executed 1 database query for this request.');
    res.json({
      data,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1 && total > 0,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch missions' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

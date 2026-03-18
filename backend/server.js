const express = require('express');
const cors = require('cors');
const { db, initDB } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: '*' }));
app.use(express.json());

app.use('/api/auth', require('./routes/auth')(db));
app.use('/api/books', require('./routes/books')(db));
app.use('/api/issues', require('./routes/issues')(db));
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

initDB().then(() => {
  app.listen(PORT, () => {
    console.log('\n📚 Library Management API running at http://localhost:' + PORT);
    // console.log('\n🔑 Default credentials:');
    // console.log('   Admin:  admin@library.com  /  Admin@123');
    // console.log('   Member: member@library.com /  Member@123\n');
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});

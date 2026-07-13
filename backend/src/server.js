require('dotenv').config();
const app = require('./app');
const connectDB = async () => {
  const conn = require('./config/db');
  await conn();
};

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
});

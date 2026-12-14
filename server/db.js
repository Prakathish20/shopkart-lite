const mongoose = require('mongoose');
// Cache the connection so serverless calls reuse it
const cache = global._mongo || (global._mongo = {});
module.exports = async () => {
  cache.p = cache.p || mongoose.connect(process.env.MONGO_URI).catch((e) => { cache.p = null; throw e; });
  return cache.p;
};

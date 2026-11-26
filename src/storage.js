const { createClient } = require('@supabase/supabase-js');

let client;

function bucket() {
  if (!client) {
    const { SUPABASE_URL, SUPABASE_SERVICE_KEY } = process.env;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
      throw new Error('Thiếu cấu hình Supabase Storage');
    }
    client = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  }
  return client.storage.from('attachments');
}

module.exports = { bucket };

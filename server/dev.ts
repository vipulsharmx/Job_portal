import { app } from './app';
import { storageMode } from './db';

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`Rozgar API listening on http://localhost:${port}  (storage: ${storageMode})`));

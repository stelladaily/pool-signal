import http from 'node:http';
import {handler} from './handler.mjs';
const port=Number(process.env.PORT)||3000;
http.createServer(handler).listen(port,'0.0.0.0',()=>console.log('Pool Signal: http://localhost:'+port));

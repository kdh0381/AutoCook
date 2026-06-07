import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import recipeRoutes from './routes/recipe.js'; 

dotenv.config();

const app = express();

// 기본 미들웨어 설정
app.use(cors());
app.use(express.json());

// 라우팅 설정
// 클라이언트가 '/api/recipe'로 시작하는 요청을 보내면, recipeRoutes 파일로 보냅니다.
app.use('/api/recipe', recipeRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`백엔드 서버가 포트 ${PORT}에서 작동 중입니다!`));
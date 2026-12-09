import { Router } from 'express';
import pool from '../../config/db.js';
import { corporateLogin } from '../../controllers/corporate/corporateAuthController.js';
import { authenticateJWT, requireRole } from '../../middleware/authMiddleware.js';
import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';

const router = Router();

router.post('/login', corporateLogin);
router.get('/profile',authenticateJWT,requireRole('corporate'),async(req: AuthenticatedRequest,res)=>{
    const {rows}=await pool.query("SELECT id,name,email,logo_url FROM corporates WHERE id=$1 AND status='Active'",[req.user?.id]);
    if(!rows[0]) {
        res.status(404).json({success:false,message:'Account profile unavailable.'});
        return;
    }
    res.set('Cache-Control','no-store').json({success:true,data:rows[0]});
});

export default router;

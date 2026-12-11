import pool from '../config/db.js';
import express, { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/authMiddleware.js';
import { manage, requireActiveCareAccount } from './access.js';
import { careError, limited, endpoint, respond, download, CareError } from './core.js';
import { doctorAuth, managementDoctors, ownDoctor } from './doctors.js';
import { consultations } from './consultations.js';
import { prescriptions, prescriptionPdf } from './prescriptions.js';
import { inventory, pharmacyCatalog } from './inventory.js';
import { orders, orderSummary } from './orders.js';
import { reports } from './reports.js';
import { stores } from './stores.js';
import { specialties } from './specialties.js';
import { medicalCenters } from './clinics.js';
import { userClinicReports } from './clinicUser.js';
import { healthBookings, healthOrganizations, healthOverview, healthPackages, healthProviders, healthSponsorship, serviceSettings, userHealth } from './health.js';
import { programs } from './programs.js';
import { catalog } from './catalog.js';
import { partnerAdmin, requestAdmin, userRequests } from './partners.js';
import { nriAdmin, nriUser } from './nri.js';
import { opticalAdmin, opticalUser } from './optical.js';

const care = Router();
care.use('/doctor/auth', express.json({limit:'16kb'}),doctorAuth);

const management=Router();
management.use(requireRole('admin','superadmin'),manage('manageServices'),limited(240,60000),express.json({limit:'6mb'}));
management.get('/operators',endpoint(async(req,res)=>{
    if(req.user.kind!=='superadmin') throw new CareError(403,'Only Super Admin can assign operators.');
    const {rows}=await pool.query("SELECT id,name FROM admins WHERE status='Active' AND permissions->'manageServices'='true'::jsonb ORDER BY name,id");
    respond(res,rows);
}));
management.get('/specialties',endpoint(async(_req,res)=>respond(res,specialties)));
management.get('/consultation-settings',endpoint(async(_req,res)=>{
    respond(res,{stunConfigured:!!process.env.CARE_STUN_URLS,
        turnConfigured:!!(process.env.CARE_TURN_URLS&&process.env.CARE_TURN_SECRET),roomSeconds:120});
}));
management.get('/prescription-template',endpoint(async(_req,res)=>{
    const now=new Date();
    const pdf=await prescriptionPdf({reference:'',consultation_reference:'[Consultation reference]',requested_at:now,submitted_at:null,
        patient_name:'[Patient name]',patient_age:null,patient_gender:null,
        doctor:{name:'[Doctor name]',specialty:'[Specialization]',registration:'[Registration number]'}},
    {assessment:'[Clinical assessment]',notes:'',advice:'[Doctor advice]',followUp:'[Follow-up instructions]',
        medicines:[{name:'[Medicine]',strength:'[Strength]',dosage:'[Dosage]',frequency:'[Frequency]',
            duration:'[Duration]',route:'[Route]',instructions:'[Instructions]'}]});
    download(res,'application/pdf','ZoroCare-template.pdf',pdf,true);
}));
management.use('/doctors',managementDoctors);
management.use('/consultations',consultations);
management.use('/prescriptions',prescriptions);
management.use('/stores',stores);
management.use('/inventory',inventory);
management.use('/orders/overview',orderSummary);
management.use('/orders',orders);
management.use('/reports',reports);
management.use('/medical-centers',express.json({limit:'6mb'}),medicalCenters);
management.use('/health/providers',healthProviders);
management.use('/health/organizations',healthOrganizations);
management.use('/health/packages',healthPackages);
management.use('/health/bookings',healthBookings);
management.use('/health/overview',healthOverview);
management.use('/health/sponsorship',healthSponsorship);
management.use('/settings',serviceSettings);
management.use('/programs',programs);
management.use('/catalog',catalog);
management.use('/partners/:service',partnerAdmin);
management.use('/requests/:service',requestAdmin);
management.use('/nri',nriAdmin);
management.use('/optical',opticalAdmin);

const doctor=Router();
doctor.use(requireRole('doctor'),requireActiveCareAccount,limited(450,60000),express.json({limit:'128kb'}));
doctor.use('/profile',ownDoctor);
doctor.use('/consultations',consultations);
doctor.use('/prescriptions',prescriptions);

const user=Router();
// The optical order carries an optional prescription document (up to 2 MB, base64 encoded); every other user route stays small.
const bodyLimit=express.json({limit:'96kb'});
const opticalBody=express.json({limit:'3200kb'});
user.use(requireRole('user'),requireActiveCareAccount,limited(450,60000),(req,res,next)=>
    (req.method==='POST'&&req.path==='/optical/orders'?opticalBody:bodyLimit)(req,res,next));
user.use('/consultations',consultations);
user.use('/prescriptions',prescriptions);
user.use('/pharmacy',pharmacyCatalog);
user.use('/orders',orders);
user.use('/health/reports',userClinicReports);
user.use('/health',userHealth);
user.use('/ambulance',userRequests('ambulance'));
user.use('/dental',userRequests('dental'));
user.use('/eye',userRequests('eye'));
user.use('/nri',nriUser);
user.use('/optical',opticalUser);

care.use('/management',authenticateJWT,management);
care.use('/doctor',authenticateJWT,doctor);
care.use('/user',authenticateJWT,user);
care.use((_req,res)=>{res.status(404).json({success:false,message:'Care endpoint not found.'});});
care.use(careError);
export default care;

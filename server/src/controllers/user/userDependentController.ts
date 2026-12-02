import { Response } from 'express';
import { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import {
    getDependentsByUserIdDb,
    countDependentsByUserIdDb,
    createDependentDb,
    updateDependentDb,
    deleteDependentDb,
} from '../../models/user/userDependentModel.js';

export const getUserDependents = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ success: false, message: 'Unauthorized user.' });
            return;
        }

        const dependents = await getDependentsByUserIdDb(userId);
        res.status(200).json({ success: true, data: dependents });
    } catch (error) {
        console.error('Get Dependents Error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch dependents.' });
    }
};

export const addUserDependent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ success: false, message: 'Unauthorized user.' });
            return;
        }

        const count = await countDependentsByUserIdDb(userId);
        if (count >= 10) {
            res.status(400).json({ success: false, message: 'Maximum limit of 10 dependents reached.' });
            return;
        }

        const { name, relation, age, gender, phone, email, bloodGroup, location, avatar } = req.body;

        if (!name?.trim() || !relation?.trim() || !age || Number(age) <= 0 || !gender?.trim() || !phone?.trim()) {
            res.status(400).json({
                success: false,
                message: 'Name, relation, valid age, gender, and phone are required.',
            });
            return;
        }

        const dependent = await createDependentDb(userId, {
            name: name.trim(),
            relation: relation.trim(),
            age: Number(age),
            gender: gender.trim(),
            phone: phone.trim(),
            email: email?.trim() || null,
            blood_group: bloodGroup?.trim() || null,
            location: location?.trim() || null,
            avatar: avatar || null,
        });

        res.status(201).json({
            success: true,
            message: 'Dependent added successfully.',
            data: dependent,
        });
    } catch (error) {
        console.error('Add Dependent Error:', error);
        res.status(500).json({ success: false, message: 'Failed to add dependent.' });
    }
};

export const updateUserDependent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;
        const dependentId = Number(req.params.id);

        if (!userId) {
            res.status(401).json({ success: false, message: 'Unauthorized user.' });
            return;
        }

        if (!dependentId || Number.isNaN(dependentId)) {
            res.status(400).json({ success: false, message: 'Invalid dependent ID.' });
            return;
        }

        const { name, relation, age, gender, phone, email, bloodGroup, location, avatar } = req.body;

        if (!name?.trim() || !relation?.trim() || !age || Number(age) <= 0 || !gender?.trim() || !phone?.trim()) {
            res.status(400).json({
                success: false,
                message: 'Name, relation, valid age, gender, and phone are required.',
            });
            return;
        }

        const updated = await updateDependentDb(dependentId, userId, {
            name: name.trim(),
            relation: relation.trim(),
            age: Number(age),
            gender: gender.trim(),
            phone: phone.trim(),
            email: email?.trim() || null,
            blood_group: bloodGroup?.trim() || null,
            location: location?.trim() || null,
            avatar: avatar || null,
        });

        if (!updated) {
            res.status(404).json({ success: false, message: 'Dependent not found.' });
            return;
        }

        res.status(200).json({
            success: true,
            message: 'Dependent updated successfully.',
            data: updated,
        });
    } catch (error) {
        console.error('Update Dependent Error:', error);
        res.status(500).json({ success: false, message: 'Failed to update dependent.' });
    }
};

export const deleteUserDependent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;
        const dependentId = Number(req.params.id);

        if (!userId) {
            res.status(401).json({ success: false, message: 'Unauthorized user.' });
            return;
        }

        if (!dependentId || Number.isNaN(dependentId)) {
            res.status(400).json({ success: false, message: 'Invalid dependent ID.' });
            return;
        }

        const deleted = await deleteDependentDb(dependentId, userId);
        if (!deleted) {
            res.status(404).json({ success: false, message: 'Dependent not found.' });
            return;
        }

        res.status(200).json({ success: true, message: 'Dependent removed successfully.' });
    } catch (error) {
        console.error('Delete Dependent Error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete dependent.' });
    }
};
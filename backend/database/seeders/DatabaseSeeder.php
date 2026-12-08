<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed initial Cabuyao BarangayConnect actors for future backend integration.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'juan.delacruz@cabuyao.ph'],
            [
                'name' => 'Juan Dela Cruz',
                'password' => 'Password123!',
                'role' => 'Resident',
                'contact' => '0917-482-1930',
                'barangay' => 'Brgy. Banay-banay',
                'address' => 'Katapatan Homes Phase 2, Banay-banay, Cabuyao',
                'verification_status' => 'Verified',
                'verified_at' => now(),
                'verified_by' => 'Hon. Elena Reyes (Barangay Admin)',
            ]
        );

        User::updateOrCreate(
            ['email' => 'maria.santos@cabuyao.ph'],
            [
                'name' => 'Maria Clara Santos',
                'password' => 'Password123!',
                'role' => 'Resident',
                'contact' => '0928-615-4082',
                'barangay' => 'Brgy. Mamatid',
                'address' => 'Blk 14 Lot 8 Mabuhay City, Mamatid, Cabuyao',
                'verification_status' => 'Pending',
            ]
        );

        User::updateOrCreate(
            ['email' => 'admin@barangayconnect.cabuyao.gov.ph'],
            [
                'name' => 'Hon. Elena Reyes',
                'password' => 'Admin123!',
                'role' => 'Barangay Admin',
                'contact' => '0918-900-1122',
                'barangay' => 'Brgy. Poblacion Uno',
                'address' => 'Cabuyao City Operations & IHELP Desk',
                'verification_status' => 'Verified',
                'verified_at' => now(),
                'verified_by' => 'System Administrator',
            ]
        );

        User::updateOrCreate(
            ['email' => 'staff@barangayconnect.cabuyao.gov.ph'],
            [
                'name' => 'Engr. Marco Villanueva',
                'password' => 'Staff123!',
                'role' => 'Barangay Staff',
                'contact' => '0917-555-0194',
                'barangay' => 'Brgy. Banay-banay',
                'address' => 'Barangay Action Desk & Engineering Unit',
                'verification_status' => 'Verified',
                'verified_at' => now(),
                'verified_by' => 'Hon. Elena Reyes',
            ]
        );
    }
}

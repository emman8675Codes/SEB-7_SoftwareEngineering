<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add BarangayConnect actor role, Cabuyao address, and resident verification columns.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('Resident')->after('password');
            $table->string('contact', 30)->nullable()->after('role');
            $table->string('barangay', 100)->nullable()->after('contact');
            $table->string('address', 255)->nullable()->after('barangay');
            $table->string('verification_status', 30)->default('Pending')->after('address');
            $table->timestamp('verified_at')->nullable()->after('verification_status');
            $table->string('verified_by')->nullable()->after('verified_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'role',
                'contact',
                'barangay',
                'address',
                'verification_status',
                'verified_at',
                'verified_by',
            ]);
        });
    }
};

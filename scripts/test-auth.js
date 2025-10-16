/**
 * Simple script to test the authentication system
 */
import crypto from 'crypto';
import pg from 'pg';
const { Pool } = pg;

// Connect to the database
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Password hashing function (should match storage.ts implementation)
function hashPassword(password) {
  // Generate a salt for this password
  const salt = crypto.randomBytes(16).toString('hex');
  
  // Hash password with salt
  const hash = crypto.createHmac('sha256', salt)
    .update(password)
    .digest('hex');
  
  // Return as hash.salt format
  return `${hash}.${salt}`;
}

// Password verification function
function verifyPassword(password, storedHash) {
  // Split hash and salt
  const [hash, salt] = storedHash.split('.');
  
  // If missing either part, verification fails
  if (!hash || !salt) return false;
  
  // Hash the input password with the same salt
  const inputHash = crypto.createHmac('sha256', salt)
    .update(password)
    .digest('hex');
  
  // Compare hashes
  return hash === inputHash;
}

// Test mentor user function
async function testMentorAuth() {
  console.log('Testing mentor authentication...');
  
  try {
    // Check if test mentor exists
    const userCheck = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      ['mentor@test.com']
    );
    
    if (userCheck.rows.length === 0) {
      console.log('Creating test mentor user...');
      
      // Create mentor record
      const mentorResult = await pool.query(
        'INSERT INTO mentors (email, first_name, last_name, role, expertise, bio) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
        ['mentor@test.com', 'Test', 'Mentor', 'Senior Developer', JSON.stringify(['Engineering', 'Technical Growth']), 'Test mentor bio']
      );
      
      const mentorId = mentorResult.rows[0].id;
      
      // Create user record with hashed password
      const hashedPassword = hashPassword('password123');
      await pool.query(
        'INSERT INTO users (email, password, user_type, mentor_id, is_admin) VALUES ($1, $2, $3, $4, $5)',
        ['mentor@test.com', hashedPassword, 'Mentor', mentorId, false]
      );
      
      console.log('Test mentor created successfully!');
    } else {
      const user = userCheck.rows[0];
      console.log('Test mentor exists:', user);
      
      // Test password verification
      const testPassword = 'password123';
      const isVerified = verifyPassword(testPassword, user.password);
      
      console.log(`Password verification test for mentor: ${isVerified ? 'SUCCESS' : 'FAILED'}`);
      
      if (!isVerified) {
        // Update password for testing
        console.log('Updating mentor password for testing...');
        const hashedPassword = hashPassword('password123');
        await pool.query(
          'UPDATE users SET password = $1 WHERE email = $2',
          [hashedPassword, 'mentor@test.com']
        );
        console.log('Password updated successfully!');
      }
    }
  } catch (error) {
    console.error('Error testing mentor auth:', error);
  }
}

// Test mentee user function
async function testMenteeAuth() {
  console.log('Testing mentee authentication...');
  
  try {
    // Check if test mentee exists
    const userCheck = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      ['mentee@test.com']
    );
    
    if (userCheck.rows.length === 0) {
      console.log('Creating test mentee user...');
      
      // Create mentee record
      const menteeResult = await pool.query(
        'INSERT INTO mentees (email, first_name, last_name, role, interests, goals) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
        ['mentee@test.com', 'Test', 'Mentee', 'Junior Developer', JSON.stringify(['Engineering', 'Career Planning']), 'Test mentee goals']
      );
      
      const menteeId = menteeResult.rows[0].id;
      
      // Create user record with hashed password
      const hashedPassword = hashPassword('password123');
      await pool.query(
        'INSERT INTO users (email, password, user_type, mentee_id, is_admin) VALUES ($1, $2, $3, $4, $5)',
        ['mentee@test.com', hashedPassword, 'Mentee', menteeId, false]
      );
      
      console.log('Test mentee created successfully!');
    } else {
      const user = userCheck.rows[0];
      console.log('Test mentee exists:', user);
      
      // Test password verification
      const testPassword = 'password123';
      const isVerified = verifyPassword(testPassword, user.password);
      
      console.log(`Password verification test for mentee: ${isVerified ? 'SUCCESS' : 'FAILED'}`);
      
      if (!isVerified) {
        // Update password for testing
        console.log('Updating mentee password for testing...');
        const hashedPassword = hashPassword('password123');
        await pool.query(
          'UPDATE users SET password = $1 WHERE email = $2',
          [hashedPassword, 'mentee@test.com']
        );
        console.log('Password updated successfully!');
      }
    }
  } catch (error) {
    console.error('Error testing mentee auth:', error);
  }
}

// Main function to run tests
async function main() {
  try {
    await testMentorAuth();
    console.log('--------------------------');
    await testMenteeAuth();
    
    console.log('\nTests completed. You can now try logging in with:');
    console.log('- mentor@test.com / password123');
    console.log('- mentee@test.com / password123');
  } catch (error) {
    console.error('Test error:', error);
  } finally {
    // Close the database connection
    await pool.end();
  }
}

// Run the tests
main();
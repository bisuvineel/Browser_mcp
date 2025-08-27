# E2E Test Cases for AutomationExercise.com
## Login and Registration Functionality

### Test Environment
- **Application URL:** https://www.automationexercise.com/
- **Browser:** Chrome (Latest)
- **Test Data:** Various valid/invalid credentials

---

## 🔐 LOGIN TEST CASES

### **TC_LOGIN_001: Valid Login with Existing User**
**Objective:** Verify user can successfully login with valid credentials

**Pre-conditions:**
- User has a valid registered account
- Browser is launched and application is accessible

**Test Steps:**
1. Navigate to https://www.automationexercise.com/
2. Click on "Signup / Login" link in the navigation bar
3. Locate the "Login to your account" section
4. Enter valid email address in the email field (data-qa='login-email')
5. Enter valid password in the password field (data-qa='login-password')
6. Click on "Login" button (data-qa='login-button')

**Expected Results:**
- User is successfully logged in
- Page redirects to home page
- "Logged in as [username]" is displayed in navigation
- "Logout" link is visible
- No error messages are displayed

**Test Data:**
- Email: eqtest@test.com
- Password: testing123

---

### **TC_LOGIN_002: Invalid Login - Wrong Email**
**Objective:** Verify system handles invalid email gracefully

**Pre-conditions:**
- Browser is launched and application is accessible

**Test Steps:**
1. Navigate to https://www.automationexercise.com/
2. Click on "Signup / Login" link
3. Enter invalid/non-existent email in email field
4. Enter any password in password field
5. Click on "Login" button

**Expected Results:**
- Login fails
- Error message "Your email or password is incorrect!" is displayed
- User remains on login page
- No redirection occurs

**Test Data:**
- Email: invalid@nonexistent.com
- Password: anypassword

---

### **TC_LOGIN_003: Invalid Login - Wrong Password**
**Objective:** Verify system handles incorrect password appropriately

**Pre-conditions:**
- Browser is launched and application is accessible
- Valid email exists in system

**Test Steps:**
1. Navigate to https://www.automationexercise.com/
2. Click on "Signup / Login" link
3. Enter valid email in email field
4. Enter incorrect password in password field
5. Click on "Login" button

**Expected Results:**
- Login fails
- Error message "Your email or password is incorrect!" is displayed
- User remains on login page
- Password field may be cleared for security

**Test Data:**
- Email: eqtest@test.com
- Password: wrongpassword123

---

### **TC_LOGIN_004: Empty Credentials**
**Objective:** Verify validation for empty login fields

**Pre-conditions:**
- Browser is launched and application is accessible

**Test Steps:**
1. Navigate to https://www.automationexercise.com/
2. Click on "Signup / Login" link
3. Leave email field empty
4. Leave password field empty
5. Click on "Login" button

**Expected Results:**
- Login fails
- HTML5 validation messages appear
- Email field shows "Please fill out this field" or similar
- Form submission is prevented
- User remains on login page

---

### **TC_LOGIN_005: SQL Injection Attempt**
**Objective:** Verify system is protected against SQL injection attacks

**Pre-conditions:**
- Browser is launched and application is accessible

**Test Steps:**
1. Navigate to https://www.automationexercise.com/
2. Click on "Signup / Login" link
3. Enter SQL injection payload in email field: `admin'--`
4. Enter any password or leave empty
5. Click on "Login" button

**Expected Results:**
- Login fails securely
- No SQL error messages are exposed
- Standard error message is displayed
- No unauthorized access granted
- Application remains stable

---

### **TC_LOGIN_006: Logout Functionality**
**Objective:** Verify user can successfully logout

**Pre-conditions:**
- User is already logged in

**Test Steps:**
1. Ensure user is logged in (see "Logged in as [username]")
2. Click on "Logout" link in navigation
3. Verify redirection and session termination

**Expected Results:**
- User is successfully logged out
- Page redirects to login/signup page
- "Logged in as [username]" disappears
- "Signup / Login" link reappears
- Session is completely terminated

---

## 📝 REGISTRATION TEST CASES

### **TC_REG_001: Valid Registration - New User**
**Objective:** Verify new user can successfully register with valid data

**Pre-conditions:**
- Browser is launched and application is accessible
- Email address is not already registered

**Test Steps:**
1. Navigate to https://www.automationexercise.com/
2. Click on "Signup / Login" link
3. In "New User Signup!" section, enter name and unique email
4. Click "Signup" button
5. Fill account information form:
   - Select title (Mr./Mrs.)
   - Enter password
   - Select date of birth (day, month, year)
   - Check newsletter and special offers checkboxes (optional)
6. Fill address information:
   - First name
   - Last name
   - Company (optional)
   - Address
   - Address 2 (optional)
   - Country (select from dropdown)
   - State
   - City
   - Zipcode
   - Mobile number
7. Click "Create Account" button

**Expected Results:**
- Account is successfully created
- "ACCOUNT CREATED!" page is displayed
- Success message confirms account creation
- User can continue to complete registration process

**Test Data:**
- Name: TestUser[timestamp]
- Email: testuser[timestamp]@example.com
- Password: SecurePass123!
- First Name: Test
- Last Name: User
- Address: 123 Main Street
- Country: United States
- State: California
- City: Los Angeles
- Zipcode: 90210
- Mobile: 5551234567

---

### **TC_REG_002: Duplicate Email Registration**
**Objective:** Verify system prevents registration with existing email

**Pre-conditions:**
- Browser is launched and application is accessible
- Email address is already registered in system

**Test Steps:**
1. Navigate to https://www.automationexercise.com/
2. Click on "Signup / Login" link
3. Enter name and existing email address
4. Click "Signup" button

**Expected Results:**
- Registration is prevented
- Error message "Email Address already exist!" is displayed
- User remains on signup page
- No duplicate account is created

**Test Data:**
- Name: AnyName
- Email: eqtest@test.com (existing email)

---

### **TC_REG_003: Invalid Email Format**
**Objective:** Verify email validation during registration

**Pre-conditions:**
- Browser is launched and application is accessible

**Test Steps:**
1. Navigate to https://www.automationexercise.com/
2. Click on "Signup / Login" link
3. Enter name and invalid email format
4. Click "Signup" button

**Expected Results:**
- HTML5 email validation triggers
- Error message about invalid email format
- Form submission is prevented
- User prompted to enter valid email

**Test Data:**
- Name: TestUser
- Email: invalidemail (no @ symbol)
- Email: test@.com (invalid format)
- Email: @example.com (missing local part)

---

### **TC_REG_004: Empty Required Fields**
**Objective:** Verify validation for required fields in registration

**Test Steps:**
1. Navigate to signup page
2. Leave name field empty
3. Enter valid email
4. Click "Signup" button
5. Repeat with email field empty
6. Try proceeding through account creation with missing required fields

**Expected Results:**
- HTML5 validation prevents form submission
- "Please fill out this field" messages appear
- All required fields must be completed
- Form highlights missing fields

---

### **TC_REG_005: Password Strength Validation**
**Objective:** Verify password requirements and strength validation

**Test Steps:**
1. Complete initial signup steps
2. Try various password combinations:
   - Very short password (< 6 characters)
   - Password without special characters
   - Password without numbers
   - Very long password (> 50 characters)
3. Attempt to proceed with each password type

**Expected Results:**
- System may enforce password strength requirements
- Appropriate feedback for weak passwords
- Strong passwords are accepted
- Password requirements are clearly communicated

---

### **TC_REG_006: Date of Birth Validation**
**Objective:** Verify date of birth selection and validation

**Test Steps:**
1. Complete signup to account information page
2. Test date of birth selection:
   - Select valid birth date (adult)
   - Select future date
   - Select date making user under 13
3. Complete registration process

**Expected Results:**
- Valid birth dates are accepted
- Future dates may be rejected or cause validation error
- Age restrictions may apply based on business rules
- Date selection dropdowns function correctly

---

### **TC_REG_007: Country and Address Validation**
**Objective:** Verify address information validation

**Test Steps:**
1. Complete signup to address information section
2. Test various country selections
3. Enter different address formats
4. Test zip code validation for selected country
5. Complete registration

**Expected Results:**
- All supported countries are selectable
- Address fields accept various formats
- Zip code validation may vary by country
- Required address fields are enforced

---

### **TC_REG_008: Mobile Number Validation**
**Objective:** Verify mobile number format validation

**Test Steps:**
1. Navigate to address information section
2. Enter various mobile number formats:
   - Valid 10-digit number
   - Number with country code
   - Invalid formats (letters, special chars)
   - Very short/long numbers
3. Complete registration

**Expected Results:**
- Valid mobile numbers are accepted
- Invalid formats trigger validation errors
- International formats may be supported
- Clear error messages for invalid formats

---

### **TC_REG_009: Form Data Persistence**
**Objective:** Verify form data is retained during validation errors

**Test Steps:**
1. Fill out complete registration form
2. Intentionally cause validation error (e.g., duplicate email)
3. Check if previously entered data is retained

**Expected Results:**
- Valid form data is preserved
- User doesn't lose progress due to single field error
- Only problematic fields are cleared/highlighted
- Good user experience maintained

---

### **TC_REG_010: Complete Registration Flow**
**Objective:** Verify end-to-end registration and first login

**Test Steps:**
1. Complete full registration process with valid data
2. Navigate through account creation confirmation
3. Attempt to login with newly created credentials
4. Verify account functionality

**Expected Results:**
- Account creation is fully completed
- Confirmation pages display correctly
- New credentials work for immediate login
- User account is fully functional
- All user data is properly stored

---

## 🔄 INTEGRATION TEST CASES

### **TC_INT_001: Registration to Login Flow**
**Objective:** Verify seamless transition from registration to login

**Test Steps:**
1. Complete new user registration
2. Logout (if automatically logged in)
3. Use new credentials to login
4. Verify account access and functionality

**Expected Results:**
- Registration creates functional account
- Credentials work immediately
- User data is accessible
- Full functionality is available

---

### **TC_INT_002: Multiple Login Sessions**
**Objective:** Verify system handles multiple login attempts

**Test Steps:**
1. Login with valid credentials
2. Open new browser tab/window
3. Attempt to login again with same credentials
4. Test session behavior

**Expected Results:**
- System handles multiple sessions appropriately
- Security measures prevent unauthorized access
- Session management works correctly
- No data corruption occurs

---

## 📊 TEST DATA MATRIX

| Test Case | Email | Password | Expected Result |
|-----------|-------|----------|----------------|
| TC_LOGIN_001 | eqtest@test.com | testing123 | Success |
| TC_LOGIN_002 | invalid@test.com | anypass | Failure |
| TC_LOGIN_003 | eqtest@test.com | wrongpass | Failure |
| TC_LOGIN_004 | (empty) | (empty) | Validation Error |
| TC_REG_001 | new[timestamp]@test.com | SecurePass123! | Success |
| TC_REG_002 | eqtest@test.com | anypass | Duplicate Error |

---

## 🏷️ TEST EXECUTION NOTES

### **Environment Setup:**
- Clear browser cache before test execution
- Use incognito/private browsing for independent tests
- Verify network connectivity and application availability

### **Data Management:**
- Use timestamp-based unique identifiers for test data
- Clean up test accounts after execution (if possible)
- Maintain separate test data sets for different environments

### **Automation Considerations:**
- All selectors use data-qa attributes where available
- XPath selectors provided as fallback
- Wait strategies implemented for dynamic content
- Error handling for network delays and timeouts

---

## 📋 EXECUTION CHECKLIST

- [ ] Test environment is prepared
- [ ] Test data is available and valid
- [ ] Browser is configured correctly
- [ ] Network connection is stable
- [ ] Application is accessible
- [ ] Test execution results are documented
- [ ] Issues are reported with proper details
- [ ] Test data cleanup is performed

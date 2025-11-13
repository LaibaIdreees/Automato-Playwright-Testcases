import { test, expect } from '@playwright/test';
const playwright = require('playwright');

// Test 1: Basic user authentication
test('User Sign-in', async ({ page }) => {
  // Navigate to the sign-in page
  await page.goto('https://dev.automatoai.com/sign-in/');
  
  // Fill in login credentials
  await page.locator('input[name="email"]').fill('laiba.idrees@automatoai.com');
  await page.locator('input[name="password"]').fill('123456');
  
  // Click the login button
  await page.getByRole('button', { name: 'Log In' }).click();
  
  // Verify successful login by checking URL redirect
  await expect(page).toHaveURL(/saved-products/); 
});

// Helper function to handle login process
// This function can be reused across multiple tests
async function login(page) {
  // Navigate to sign-in page
  await page.goto('https://dev.automatoai.com/sign-in/');
  
  // Fill in credentials
  await page.locator('input[name="email"]').fill('laiba.idrees@automatoai.com');
  await page.locator('input[name="password"]').fill('123456');
  
  // Submit login form
  await page.getByRole('button', { name: 'Log In' }).click();
  
  // Verify successful login
  await expect(page).toHaveURL(/saved-products/); 
}

// Test 2: Complete content generation workflow
test('Automato manually generating content', async ({ page }) => {
  // Step 1: Login to the application
  await login(page);

  // Step 2: Navigate to ASIN processing page
  await page.goto("https://dev.automatoai.com/fetch-asin/");
  
  // Step 3: Enter product ASIN (Amazon Standard Identification Number)
  await page.getByPlaceholder('Enter up to 10 ASINs / Paste product link').fill('B07MZP9247');
  
  // Step 4: Click "Run Manual" button to start processing
  const runManualButton = page.getByText('Run Manual');
  await runManualButton.click();

  // Step 5: Verify the button state changes (should disappear and show loading)
  await expect(page.getByText('Run Manual')).toHaveCount(0);
  const loadingButton = page.getByText('Loading');
  await expect(loadingButton).toBeDisabled();

  console.log('"Run Manual" clicked → "Loading" button is disabled as expected');
  
  // Step 6: Wait for and click the first "Next" button
  await clickNextButton(page, 1);
  
  // Step 7: Wait for and click the second "Next" button
  await clickNextButton(page, 2);
  
  // Step 8: Loop through and select checkboxes in the data grid
  // This loop processes the first 8 checkboxes in the MUI DataGrid
  for (let i = 0; i < 8; i++) {
    // Locate the checkbox at index 'i' in the data grid
    const checkboxLocator = page.locator(`.MuiDataGrid-virtualScrollerRenderZone input[type="checkbox"]`).nth(i);

    try {
      // Scroll the checkbox into view if it's not visible
      await checkboxLocator.scrollIntoViewIfNeeded();
      
      // Check if the checkbox is already selected
      const isChecked = await checkboxLocator.isChecked();
      
      // Only check the checkbox if it's not already checked
      if (!isChecked) {
        await checkboxLocator.check({ force: true }); // Force click to bypass any overlays
      }
    } catch (e) {
      // Handle cases where checkbox might not exist or be accessible
      console.warn(`⚠️ Failed to check checkbox ${i}:`, e.message);
    }
  }
  
  // Step 9: Click "Arrange Keywords" button to proceed to keyword arrangement
  await page.getByRole('button', { name: 'Arrange Keywords' }).click();
  
  // Step 10: Wait for draggable elements to appear
  await page.waitForSelector('[data-rbd-draggable-id]');
  
  // Step 11: Locate the target dropzone for keywords
  const targetDropzone = await page.locator('[data-rbd-droppable-id="restKeywords"]');

  // Step 12: Get all draggable keyword cards
  const cards = page.locator('[data-rbd-draggable-id]');
  const cardCount = await cards.count();
  
  // Step 13: Loop through and drag the first 3 cards (or fewer if less than 3 exist)
  // This loop demonstrates drag-and-drop functionality for keyword arrangement
  for (let i = 0; i < Math.min(3, cardCount); i++) {
    // Get the card at index 'i'
    const card = cards.nth(i);
    
    // Scroll the card into view to ensure it's visible for dragging
    await card.scrollIntoViewIfNeeded();
    
    // Drag the card to the target dropzone
    // This simulates user dragging keywords to arrange them
    await card.dragTo(targetDropzone);
  }
  
  // Step 14: Click "Regenerate" button to generate new content based on arranged keywords
  await page.getByRole('button', { name: 'Regenerate' }).click();
});

// Helper function to handle "Next" button clicks with proper timeout handling
async function clickNextButton(page, buttonNumber) {
  const nextBtn = page.locator('button:has-text("Next")');
  
  try {
    // Wait for button to be visible with a reasonable timeout
    await nextBtn.waitFor({ state: 'visible', timeout: 60000 }); // Reduced to 1 minute
    
    // Ensure button is in view and clickable
    await nextBtn.scrollIntoViewIfNeeded();
    
    // Wait a moment for any animations to complete
    await page.waitForTimeout(1000);
    
    // Click the button
    await nextBtn.click();
    
    console.log(`✅ Next button ${buttonNumber} clicked successfully`);
    
    // Wait for any page transitions to complete
    await page.waitForLoadState('networkidle', { timeout: 30000 });
    
  } catch (error) {
    console.error(`❌ Failed to click Next button ${buttonNumber}:`, error.message);
    
    // Try to get more context about what's happening
    const buttonText = await nextBtn.textContent().catch(() => 'Unknown');
    const isVisible = await nextBtn.isVisible().catch(() => false);
    const isEnabled = await nextBtn.isEnabled().catch(() => false);
    
    console.log(`Button state - Text: "${buttonText}", Visible: ${isVisible}, Enabled: ${isEnabled}`);
    
    // Re-throw the error to fail the test
    throw error;
  }
}

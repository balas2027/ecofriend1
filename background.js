// Sustainability dataset with keywords and ratings
const sustainabilityDatabase = {
  // Eco-Friendly Keywords
  ecoFriendly: [
    'bamboo', 'organic', 'biodegradable', 'reusable', 'recycled', 'sustainable',
    'eco-friendly', 'solar', 'natural', 'hemp', 'jute', 'cotton', 'wooden',
    'stainless steel', 'glass', 'ceramic', 'cork', 'linen', 'wool', 'silk',
    'renewable', 'compostable', 'zero waste', 'upcycled', 'fair trade',
    'carbon neutral', 'green', 'plant-based', 'vegan', 'cruelty-free',
    'energy efficient', 'led', 'rechargeable', 'refillable', 'washable'
  ],
  
  // Moderate Keywords
  moderate: [
    'aluminum', 'metal', 'paper', 'cardboard', 'fabric', 'leather',
    'synthetic', 'polyester', 'nylon', 'acrylic', 'rubber', 'silicone',
    'vinyl', 'foam', 'composite', 'blend', 'mixed materials', 'hybrid'
  ],
  
  // Not Eco-Friendly Keywords
  notEcoFriendly: [
    'plastic', 'disposable', 'single-use', 'styrofoam', 'polystyrene',
    'pvc', 'polyethylene', 'polypropylene', 'non-recyclable', 'toxic',
    'chemical', 'synthetic leather', 'fast fashion', 'microplastic',
    'non-biodegradable', 'petroleum', 'fossil fuel', 'bleached',
    'processed', 'artificial', 'preservative', 'battery powered'
  ]
};

// Product categories for better alternatives
const alternativeCategories = {
  bottle: ['Steel Water Bottle', 'Glass Water Bottle', 'Bamboo Bottle'],
  bag: ['Jute Shopping Bag', 'Canvas Tote Bag', 'Organic Cotton Bag'],
  utensils: ['Bamboo Cutlery Set', 'Stainless Steel Utensils', 'Wooden Spoons'],
  container: ['Glass Food Container', 'Stainless Steel Lunchbox', 'Bamboo Storage'],
  clothing: ['Organic Cotton T-Shirt', 'Hemp Clothing', 'Bamboo Fabric Clothes'],
  cleaning: ['Eco-Friendly Detergent', 'Natural Cleaning Products', 'Biodegradable Soap'],
  phone: ['Refurbished Phone', 'Eco Phone Case', 'Solar Phone Charger'],
  laptop: ['Energy Efficient Laptop', 'Refurbished Computer', 'Eco-Friendly Tech'],
  furniture: ['Bamboo Furniture', 'Reclaimed Wood Table', 'Sustainable Furniture'],
  beauty: ['Organic Skincare', 'Natural Cosmetics', 'Zero Waste Beauty'],
  food: ['Organic Food', 'Local Produce', 'Sustainable Snacks'],
  toy: ['Wooden Toys', 'Organic Cotton Toys', 'Educational Eco Toys'],
  book: ['E-Books', 'Recycled Paper Books', 'Digital Learning'],
  shoe: ['Eco-Friendly Shoes', 'Sustainable Footwear', 'Recycled Material Shoes']
};

// Analyze product sustainability
function analyzeProductSustainability(productTitle, productUrl = '') {
  const title = productTitle.toLowerCase();
  const url = productUrl.toLowerCase();
  const fullText = `${title} ${url}`;
  
  let ecoScore = 0;
  let moderateScore = 0;
  let notEcoScore = 0;
  
  // Check for eco-friendly keywords
  sustainabilityDatabase.ecoFriendly.forEach(keyword => {
    if (fullText.includes(keyword)) {
      ecoScore += 1;
    }
  });
  
  // Check for moderate keywords
  sustainabilityDatabase.moderate.forEach(keyword => {
    if (fullText.includes(keyword)) {
      moderateScore += 1;
    }
  });
  
  // Check for not eco-friendly keywords
  sustainabilityDatabase.notEcoFriendly.forEach(keyword => {
    if (fullText.includes(keyword)) {
      notEcoScore += 2; // Weight negative keywords more
    }
  });
  
  // Determine rating
  let rating, emoji, description, color;
  
  if (ecoScore > 0 && notEcoScore === 0) {
    rating = 'Eco-Friendly';
    emoji = '🌱';
    description = 'This product has sustainable characteristics!';
    color = '#22c55e';
  } else if (notEcoScore > ecoScore) {
    rating = 'Not Eco-Friendly';
    emoji = '❌';
    description = 'Consider looking for sustainable alternatives.';
    color = '#ef4444';
  } else {
    rating = 'Moderate';
    emoji = '⚠️';
    description = 'This product has mixed sustainability impact.';
    color = '#f59e0b';
  }
  
  return {
    rating,
    emoji,
    description,
    color,
    scores: { ecoScore, moderateScore, notEcoScore }
  };
}

// Generate alternative products
function generateAlternatives(productTitle, isAmazon = true) {
  const title = productTitle.toLowerCase();
  const alternatives = [];
  
  // Try to categorize the product and suggest alternatives
  for (const [category, suggestions] of Object.entries(alternativeCategories)) {
    if (title.includes(category) || 
        title.includes(category.slice(0, -1)) || // singular form
        title.includes(category + 's')) { // plural form
      
      suggestions.forEach(suggestion => {
        const baseUrl = isAmazon ? 'https://www.amazon.in/s?k=' : 'https://www.flipkart.com/search?q=';
        const searchQuery = encodeURIComponent(suggestion);
        alternatives.push({
          name: suggestion,
          url: baseUrl + searchQuery
        });
      });
      break;
    }
  }
  
  // If no specific category found, provide generic eco alternatives
  if (alternatives.length === 0) {
    const genericAlternatives = [
      'Eco-Friendly Alternative',
      'Sustainable Product',
      'Biodegradable Option'
    ];
    
    genericAlternatives.forEach(alt => {
      const baseUrl = isAmazon ? 'https://www.amazon.in/s?k=' : 'https://www.flipkart.com/search?q=';
      const searchQuery = encodeURIComponent(alt + ' ' + productTitle.split(' ')[0]);
      alternatives.push({
        name: alt,
        url: baseUrl + searchQuery
      });
    });
  }
  
  return alternatives.slice(0, 3); // Return top 3 alternatives
}

// Listen for messages from content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzeProduct') {
    const analysis = analyzeProductSustainability(request.productTitle, request.productUrl);
    const alternatives = generateAlternatives(request.productTitle, request.isAmazon);
    
    const result = {
      productTitle: request.productTitle,
      productUrl: request.productUrl,
      analysis,
      alternatives,
      timestamp: Date.now()
    };
    
    // Store the result
    chrome.storage.local.set({ lastAnalysis: result });
    
    sendResponse(result);
  }
  
  if (request.action === 'getLastAnalysis') {
    chrome.storage.local.get(['lastAnalysis'], (data) => {
      sendResponse(data.lastAnalysis || null);
    });
    return true; // Keep channel open for async response
  }
});

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('EcoChoice Extension installed successfully!');
});
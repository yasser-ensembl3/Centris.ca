const puppeteer = require('puppeteer');
const fs = require('fs');

// Fonction pour générer des délais aléatoires (comportement humain)
const randomDelay = (min, max) => {
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise(resolve => setTimeout(resolve, delay));
};

// Fonction pour scroller de manière humaine
const humanScroll = async (page) => {
  return await page.evaluate(() => {
    return new Promise((resolve) => {
      let totalHeight = 0;
      const distance = Math.floor(Math.random() * 300) + 200;
      const timer = setInterval(() => {
        const scrollHeight = document.body.scrollHeight;
        window.scrollBy(0, distance);
        totalHeight += distance;

        if(totalHeight >= scrollHeight){
          clearInterval(timer);
          resolve();
        }
      }, Math.floor(Math.random() * 200) + 150);
    });
  });
};

// Fonction pour remonter en haut de manière humaine
const scrollToTop = async (page) => {
  return await page.evaluate(() => {
    return new Promise((resolve) => {
      const distance = Math.floor(Math.random() * 200) + 300;
      const timer = setInterval(() => {
        const currentScroll = window.pageYOffset;
        window.scrollBy(0, -distance);
        
        if(window.pageYOffset <= 0 || window.pageYOffset >= currentScroll){
          clearInterval(timer);
          resolve();
        }
      }, Math.floor(Math.random() * 100) + 100);
    });
  });
};

// Fonction pour simuler des mouvements de souris humains
const humanMouseMovement = async (page) => {
  await page.mouse.move(
    Math.floor(Math.random() * 800) + 100,
    Math.floor(Math.random() * 600) + 100,
    { steps: Math.floor(Math.random() * 10) + 5 }
  );
  await randomDelay(200, 500);
};

// Fonction pour cliquer de manière humaine (avec mouvement préalable)
const humanClick = async (page, selector, options = {}) => {
  const element = await page.$(selector);
  if (element) {
    const box = await element.boundingBox();
    if (box) {
      await page.mouse.move(
        box.x + box.width / 2 + (Math.random() - 0.5) * 20,
        box.y + box.height / 2 + (Math.random() - 0.5) * 20,
        { steps: Math.floor(Math.random() * 8) + 3 }
      );
      
      await randomDelay(300, 800);
      
      await page.click(selector, {
        delay: Math.floor(Math.random() * 50) + 30,
        ...options
      });
    }
  } else {
    await page.click(selector, options);
  }
};

// Fonction pour taper de manière humaine avec erreurs occasionnelles
const humanType = async (page, selector, text, options = {}) => {
  const baseDelay = options.delay || 120;
  
  await page.click(selector);
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyA');
  await page.keyboard.up('Control');
  await randomDelay(100, 200);
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    
    if (Math.random() < 0.05 && i > 0) {
      const wrongChar = String.fromCharCode(97 + Math.floor(Math.random() * 26));
      await page.keyboard.type(wrongChar, { delay: baseDelay + Math.random() * 100 });
      await randomDelay(200, 400);
      await page.keyboard.press('Backspace');
      await randomDelay(100, 200);
    }
    
    await page.keyboard.type(char, { 
      delay: baseDelay + Math.random() * 80 - 40
    });
    
    if (Math.random() < 0.1) {
      await randomDelay(300, 700);
    }
  }
};

// Fonction pour scroll aléatoire pendant la navigation
const occasionalScroll = async (page) => {
  if (Math.random() < 0.3) {
    const scrollAmount = (Math.random() - 0.5) * 800;
    await page.evaluate((amount) => {
      window.scrollBy(0, amount);
    }, scrollAmount);
    await randomDelay(500, 1200);
  }
};

// Fonction pour simuler une pause de lecture/réflexion
const readingPause = async () => {
  await randomDelay(1500, 4000);
};

// Fonction pour scroll exploratoire
const exploratoryScroll = async (page) => {
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => {
      window.scrollBy(0, Math.floor(Math.random() * 400) + 300);
    });
    await randomDelay(800, 1500);
  }
  
  await readingPause();
  
  await page.evaluate(() => {
    window.scrollBy(0, -Math.floor(Math.random() * 300) - 200);
  });
  await randomDelay(500, 1000);
  
  await scrollToTop(page);
  await randomDelay(800, 1500);
};

async function scrapeCentrisCommercial() {
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-blink-features=AutomationControlled',
      '--disable-features=VizDisplayCompositor',
      '--start-maximized'
    ]
  });

  const page = await browser.newPage();

  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'webdriver', {
      get: () => undefined,
    });
    
    delete window.navigator.__proto__.webdriver;
    
    window.chrome = {
      runtime: {},
    };
    
    Object.defineProperty(navigator, 'languages', {
      get: () => ['fr-FR', 'fr', 'en'],
    });
    
    Object.defineProperty(navigator, 'plugins', {
      get: () => [1, 2, 3, 4, 5],
    });
  });

  await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  await page.setExtraHTTPHeaders({
    'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
    'Upgrade-Insecure-Requests': '1'
  });

  try {
    await page.goto('https://www.centris.ca/fr/propriete-commerciale~a-vendre', {
      waitUntil: 'domcontentloaded',
      timeout: 120000
    });

    await readingPause();
    await humanMouseMovement(page);

    try {
      await page.waitForSelector('#didomi-notice-agree-button', { 
        visible: true, 
        timeout: 10000 
      });
      
      await readingPause();
      await humanClick(page, '#didomi-notice-agree-button');
      await randomDelay(2000, 4000);
      
    } catch (error) {
      // Popup non trouvé, continuer
    }

    await exploratoryScroll(page);

    await page.waitForSelector('.select2-search__field', { 
      visible: true, 
      timeout: 15000 
    });

    await humanMouseMovement(page);
    await humanClick(page, '.select2-search__field');

    await randomDelay(1000, 2500);

    await humanType(page, '.select2-search__field', 'Montreal (Saint-Léonard)', { delay: 120 });

    await randomDelay(1200, 2000);

    await page.waitForSelector('.select2-results__option:not(.select2-results__message)', { 
      visible: true, 
      timeout: 10000 
    });

    await randomDelay(800, 1500);

    await humanClick(page, '.select2-results__option:not(.select2-results__message)');

    await new Promise(resolve => setTimeout(resolve, 3000));

    await page.waitForSelector('.select2-search__field', { 
      visible: true, 
      timeout: 15000 
    });

    await page.click('.select2-search__field');

    await randomDelay(1000, 2000);

    await page.type('.select2-search__field', 'Montreal (Montréal-Nord)', { delay: Math.floor(Math.random() * 50) + 120 });

    await randomDelay(1000, 1800);

    await page.waitForSelector('.select2-results__option:not(.select2-results__message)', { 
      visible: true, 
      timeout: 10000 
    });

    await randomDelay(600, 1200);

    await humanClick(page, '.select2-results__option:not(.select2-results__message)');

    await readingPause();

    await page.waitForSelector('#filter-search', { visible: true, timeout: 10000 });
    
    await humanMouseMovement(page);
    await humanClick(page, '#filter-search');

    await randomDelay(1500, 2500);

    await page.waitForSelector('button[data-target="#PropertyTypeSection-secondary"]', { visible: true, timeout: 10000 });
    await humanClick(page, 'button[data-target="#PropertyTypeSection-secondary"]');

    await randomDelay(1200, 2000);

    await page.waitForSelector('#MultiFamily-input', { visible: true, timeout: 10000 });
    
    await randomDelay(800, 1500);
    await humanClick(page, '#MultiFamily-input');

    await randomDelay(1000, 1800);

    await page.waitForSelector('.btn.btn-primary.btn-search.js-trigger-search', { visible: true, timeout: 10000 });
    
    await randomDelay(1000, 2000);
    await humanClick(page, '.btn.btn-primary.btn-search.js-trigger-search');

    await randomDelay(4000, 6000);

    const resultSelectors = [
      '.a-more-detail',
      '[data-category-id]',
      '#divMainResult',
      '.results',
      '#divListings'
    ];

    let resultsFound = false;
    
    for (const selector of resultSelectors) {
      try {
        await page.waitForSelector(selector, { 
          visible: true, 
          timeout: 5000 
        });
        resultsFound = true;
        break;
      } catch (error) {
        // Continuer avec le sélecteur suivant
      }
    }

    if (!resultsFound) {
      await randomDelay(3000, 5000);
    }

    await readingPause();

    await humanScroll(page);

    await readingPause();

    await scrollToTop(page);
    await randomDelay(1500, 2500);

    let currentPage = 1;
    let allLinksFromAllPages = [];

    while (true) {
      if (currentPage > 1) {
        await occasionalScroll(page);
      }
      
      const pageLinks = await page.evaluate(() => {
        const detailLinks = document.querySelectorAll('a.a-more-detail');
        const urls = [];
        const uniqueUrls = new Set();
        
        detailLinks.forEach(link => {
          const href = link.getAttribute('href');
          if (href && !uniqueUrls.has(href)) {
            uniqueUrls.add(href);
            urls.push('https://www.centris.ca' + href);
          }
        });
        
        return urls;
      });

      allLinksFromAllPages = [...allLinksFromAllPages, ...pageLinks];

      const hasNextPage = await page.evaluate(() => {
        const nextButton = document.querySelector('li.next a');
        if (!nextButton) return false;
        const parentLi = nextButton.closest('li.next');
        return parentLi && !parentLi.classList.contains('inactive');
      });

      if (!hasNextPage) {
        break;
      }

      await page.evaluate(() => {
        const nextButton = document.querySelector('li.next a');
        if (nextButton) {
          nextButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
      
      await randomDelay(2000, 4000);
      
      await humanMouseMovement(page);
      
      await humanClick(page, 'li.next a');
      
      await randomDelay(3000, 6000);

      await page.waitForSelector('.a-more-detail', { visible: true, timeout: 15000 });
      
      await readingPause();
      
      currentPage++;

      if (currentPage % 3 === 0) {
        await randomDelay(5000, 8000);
      }
    }

    const uniqueAllLinks = [...new Set(allLinksFromAllPages)];

    // Output uniquement les liens
    uniqueAllLinks.forEach((url) => {
      console.log(url);
    });

    await randomDelay(2000, 4000);

    await browser.close();
    
    return {
      links: uniqueAllLinks,
      totalPages: currentPage
    };

  } catch (error) {
    await browser.close();
    throw error;
  }
}

// Exécution du script
scrapeCentrisCommercial().catch(() => process.exit(1));
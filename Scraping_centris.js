// Script Puppeteer complet pour scraper Centris avec logs détaillés
const puppeteer = require('puppeteer');
const fs = require('fs');

// Fonction utilitaire pour les logs détaillés avec couleurs
function log(message, data = null, type = 'info') {
  const timestamp = new Date().toLocaleTimeString();
  const colors = {
    info: '\x1b[36m',    // Cyan
    success: '\x1b[32m', // Vert
    warning: '\x1b[33m', // Jaune
    error: '\x1b[31m',   // Rouge
    step: '\x1b[35m',    // Magenta
    reset: '\x1b[0m'     // Reset
  };
  
  const color = colors[type] || colors.info;
  const emoji = {
    info: '🔍',
    success: '✅',
    warning: '⚠️',
    error: '❌',
    step: '🎯'
  }[type] || '📝';
  
  console.log(`${color}[${timestamp}] ${emoji} ${message}${colors.reset}`);
  if (data) {
    console.log(`${color}           📊 ${JSON.stringify(data, null, 2)}${colors.reset}`);
  }
}

// Fonction pour prendre des screenshots avec logs
async function takeScreenshot(page, step, description = '') {
  try {
    const filename = `screenshot_${step}_${Date.now()}.png`;
    await page.screenshot({ path: filename, fullPage: true });
    log(`📸 Screenshot pris: ${filename} ${description ? '- ' + description : ''}`, null, 'success');
    return filename;
  } catch (error) {
    log(`❌ Erreur screenshot: ${error.message}`, null, 'error');
    return null;
  }
}

// Fonction pour attendre avec logs
async function waitWithLog(ms, description) {
  log(`⏳ Attente de ${ms}ms - ${description}`, null, 'info');
  await new Promise(resolve => setTimeout(resolve, ms));
}

// Fonction pour vérifier si un élément existe
async function elementExists(page, selector, timeout = 5000) {
  try {
    await page.waitForSelector(selector, { timeout });
    log(`✅ Élément trouvé: ${selector}`, null, 'success');
    return true;
  } catch (error) {
    log(`❌ Élément non trouvé: ${selector}`, { error: error.message }, 'warning');
    return false;
  }
}

// Fonction principale de scraping
async function scrapeCentris() {
  log('🚀 DÉMARRAGE DU SCRAPING CENTRIS', null, 'step');
  
  // Configuration du navigateur avec logs détaillés
  log('🔧 Configuration du navigateur...', {
    headless: false,
    viewport: { width: 1400, height: 900 },
    slowMo: 250
  }, 'info');
  
  const browser = await puppeteer.launch({
    headless: false, // Fenêtre visible
    args: [
      '--no-sandbox', 
      '--disable-setuid-sandbox',
      '--start-maximized',
      '--disable-web-security',
      '--disable-blink-features=AutomationControlled'
    ],
    defaultViewport: null,
    slowMo: 250, // Ralentit les actions pour qu'on puisse voir
    devtools: false // Peut être mis à true pour plus de debug
  });

  let page;
  
  try {
    log('🌐 Ouverture d\'une nouvelle page...', null, 'step');
    page = await browser.newPage();
    
    // Configuration de la page avec logs
    log('⚙️ Configuration de la page...', null, 'step');
    await page.setViewport({ width: 1400, height: 900 });
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36');
    
    // Écouter les événements de la page
    page.on('console', msg => {
      const type = msg.type() === 'error' ? 'error' : 'info';
      log(`🖥️ Console [${msg.type()}]: ${msg.text()}`, null, type);
    });
    
    page.on('pageerror', error => {
      log(`💥 Page Error: ${error.message}`, null, 'error');
    });
    
    page.on('response', response => {
      if (!response.ok()) {
        log(`📡 HTTP Error: ${response.status()} - ${response.url()}`, null, 'warning');
      }
    });
    
    // Navigation vers Centris
    log('🔗 Navigation vers Centris.ca...', null, 'step');
    const navigationStart = Date.now();
    
    await page.goto('https://www.centris.ca/fr/', { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });
    
    const navigationTime = Date.now() - navigationStart;
    log('✅ Page Centris chargée avec succès!', { tempsChargement: `${navigationTime}ms` }, 'success');
    
    await takeScreenshot(page, '01_page_loaded', 'Page d\'accueil Centris');
    await waitWithLog(1000, 'Stabilisation de la page');

    // ÉTAPE 1: Remplir le champ de recherche
    log('🎯 ÉTAPE 1: Remplissage du champ de recherche', null, 'step');
    
    // Vérifier que le champ de recherche existe
    if (!(await elementExists(page, '.select2-search__field', 10000))) {
      log('Tentative avec un autre sélecteur pour le champ de recherche...', null, 'warning');
      if (!(await elementExists(page, '#js-property-search-bar', 5000))) {
        throw new Error('Impossible de trouver le champ de recherche');
      }
    }
    
    log('📍 Clic sur le conteneur de recherche...', null, 'info');
    await page.click('#js-property-search-bar .select2-container');
    await waitWithLog(1500, 'Activation du champ de recherche');
    
    await takeScreenshot(page, '02_search_activated', 'Champ de recherche activé');
    
    log('⌨️ Saisie du texte "Montréal Rive-Nord"...', null, 'info');
    await page.type('.select2-search__field', 'Montréal Rive-Nord', { delay: 100 });
    
    await takeScreenshot(page, '03_text_typed', 'Texte saisi');

    // ÉTAPE 2: Attendre et sélectionner le premier résultat
    log('🎯 ÉTAPE 2: Sélection dans la dropdown', null, 'step');
    
    log('⏳ Attente de l\'apparition de la dropdown...', null, 'info');
    await page.waitForSelector('.select2-dropdown', { visible: true, timeout: 10000 });
    log('✅ Dropdown apparue!', null, 'success');
    
    await takeScreenshot(page, '04_dropdown_appeared', 'Dropdown visible');
    await waitWithLog(1000, 'Stabilisation de la dropdown');
    
    log('🎯 Sélection du premier résultat...', null, 'info');
    await page.waitForSelector('.select2-results__option--highlighted', { timeout: 5000 });
    await page.click('.select2-results__option--highlighted');
    log('✅ Premier résultat sélectionné!', null, 'success');
    
    await waitWithLog(2000, 'Traitement de la sélection');
    await takeScreenshot(page, '05_location_selected', 'Localisation sélectionnée');

    // ÉTAPE 3: Ouvrir les filtres
    log('🎯 ÉTAPE 3: Ouverture des filtres', null, 'step');
    
    if (!(await elementExists(page, '#filter-search', 5000))) {
      throw new Error('Bouton de filtres non trouvé');
    }
    
    log('🔧 Clic sur le bouton des filtres...', null, 'info');
    await page.click('#filter-search');
    
    log('⏳ Attente de l\'ouverture des filtres...', null, 'info');
    await page.waitForSelector('#secondary-search-form', { visible: true, timeout: 10000 });
    log('✅ Filtres ouverts!', null, 'success');
    
    await takeScreenshot(page, '06_filters_opened', 'Filtres ouverts');
    await waitWithLog(1000, 'Stabilisation des filtres');

    // ÉTAPE 4: Ouvrir la section "Type de propriété"
    log('🎯 ÉTAPE 4: Ouverture de la section Type de propriété', null, 'step');
    
    const propertyTypeSelector = '#PropertyTypeSection-heading-filters button';
    if (!(await elementExists(page, propertyTypeSelector, 5000))) {
      throw new Error('Section Type de propriété non trouvée');
    }
    
    log('🏠 Clic sur la section Type de propriété...', null, 'info');
    await page.click(propertyTypeSelector);
    
    log('⏳ Attente de l\'ouverture de la section...', null, 'info');
    await page.waitForSelector('#PropertyTypeSection-secondary', { visible: true, timeout: 5000 });
    log('✅ Section Type de propriété ouverte!', null, 'success');
    
    await takeScreenshot(page, '07_property_type_opened', 'Section Type de propriété ouverte');
    await waitWithLog(1000, 'Stabilisation de la section');

    // ÉTAPE 5: Sélectionner "Condo"
    log('🎯 ÉTAPE 5: Sélection du type Condo', null, 'step');
    
    const condoSelector = '#PropertyType-SellCondo-input';
    if (!(await elementExists(page, condoSelector, 5000))) {
      throw new Error('Option Condo non trouvée');
    }
    
    log('🏢 Sélection de Condo...', null, 'info');
    await page.click(condoSelector);
    log('✅ Condo sélectionné!', null, 'success');
    
    await takeScreenshot(page, '08_condo_selected', 'Condo sélectionné');
    await waitWithLog(1500, 'Traitement de la sélection');

    // ÉTAPE 6: Lancer la recherche
    log('🎯 ÉTAPE 6: Lancement de la recherche', null, 'step');
    
    const searchButtonSelector = '.js-trigger-search';
    if (!(await elementExists(page, searchButtonSelector, 5000))) {
      throw new Error('Bouton de recherche non trouvé');
    }
    
    log('🔍 Clic sur le bouton Rechercher...', null, 'info');
    const searchStart = Date.now();
    await page.click(searchButtonSelector);

    // ÉTAPE 7: Attendre le chargement des résultats
    log('🎯 ÉTAPE 7: Attente des résultats', null, 'step');
    
    log('⏳ Attente de la navigation vers la page de résultats...', null, 'info');
    await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
    
    const searchTime = Date.now() - searchStart;
    log('✅ Navigation vers les résultats terminée!', { tempsRecherche: `${searchTime}ms` }, 'success');
    
    await takeScreenshot(page, '09_results_page_loaded', 'Page de résultats chargée');
    
    log('⏳ Attente du chargement des propriétés...', null, 'info');
    await page.waitForSelector('.property-thumbnail-item', { timeout: 15000 });
    
    await waitWithLog(3000, 'Finalisation du chargement des propriétés');
    log('✅ Propriétés chargées!', null, 'success');
    
    await takeScreenshot(page, '10_properties_loaded', 'Propriétés chargées');

    // ÉTAPE 8: Compter les propriétés trouvées
    log('🎯 ÉTAPE 8: Analyse des résultats', null, 'step');
    
    const propertyCount = await page.evaluate(() => {
      return document.querySelectorAll('.property-thumbnail-item').length;
    });
    
    log('📊 Propriétés trouvées sur la page', { nombreProprietes: propertyCount }, 'success');

    // ÉTAPE 9: Scraper le HTML et les données
    log('🎯 ÉTAPE 9: Extraction des données', null, 'step');
    
    log('📄 Extraction du HTML complet...', null, 'info');
    const htmlContent = await page.content();
    
    // Sauvegarder le HTML
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const htmlFilename = `centris_results_${timestamp}.html`;
    fs.writeFileSync(htmlFilename, htmlContent, 'utf8');
    log('💾 HTML sauvegardé', { fichier: htmlFilename }, 'success');
    
    // Scraper les informations spécifiques des propriétés
    log('🏠 Extraction des données des propriétés...', null, 'info');
    const properties = await page.evaluate(() => {
      const propertyElements = document.querySelectorAll('.property-thumbnail-item');
      const results = [];
      
      propertyElements.forEach((element, index) => {
        try {
          const price = element.querySelector('.price span')?.textContent?.trim() || 'Prix non disponible';
          const address = element.querySelector('.address')?.textContent?.trim() || 'Adresse non disponible';
          const category = element.querySelector('.category')?.textContent?.trim() || 'Type non disponible';
          const mlsNumber = element.querySelector('[id^="MlsNumberNoStealth"] p')?.textContent?.trim() || 'MLS non disponible';
          const link = element.querySelector('.a-more-detail')?.href || 'Lien non disponible';
          
          // Caractéristiques (chambres, salles de bain)
          const features = element.querySelector('.features');
          let bedrooms = 'N/A';
          let bathrooms = 'N/A';
          
          if (features) {
            const bedroomElement = features.querySelector('.cac');
            const bathroomElement = features.querySelector('.sdb');
            bedrooms = bedroomElement ? bedroomElement.textContent.trim() : 'N/A';
            bathrooms = bathroomElement ? bathroomElement.textContent.trim() : 'N/A';
          }
          
          results.push({
            index: index + 1,
            mlsNumber,
            price,
            address,
            category,
            bedrooms,
            bathrooms,
            link
          });
        } catch (error) {
          console.log(`Erreur lors du scraping de la propriété ${index + 1}:`, error);
        }
      });
      
      return results;
    });

    log('✅ Extraction terminée!', { 
      nombreProprietes: properties.length,
      premieresProprietes: properties.slice(0, 3).map(p => ({ prix: p.price, adresse: p.address }))
    }, 'success');
    
    // Afficher les premiers résultats dans les logs
    log('🏠 APERÇU DES RÉSULTATS:', null, 'step');
    properties.slice(0, 5).forEach((property, index) => {
      log(`Propriété ${index + 1}`, {
        prix: property.price,
        adresse: property.address,
        type: property.category,
        chambres: property.bedrooms,
        sallesDeBain: property.bathrooms,
        mls: property.mlsNumber
      }, 'info');
    });

    // Sauvegarder les données JSON
    const jsonFilename = `centris_properties_${timestamp}.json`;
    fs.writeFileSync(jsonFilename, JSON.stringify(properties, null, 2), 'utf8');
    log('💾 Données JSON sauvegardées', { fichier: jsonFilename }, 'success');
    
    await takeScreenshot(page, '11_final_results', 'Résultats finaux');
    
    log('🎉 SCRAPING TERMINÉ AVEC SUCCÈS!', {
      totalProprietes: properties.length,
      fichierHTML: htmlFilename,
      fichierJSON: jsonFilename
    }, 'success');
    
    return {
      success: true,
      totalProperties: properties.length,
      htmlFile: htmlFilename,
      jsonFile: jsonFilename,
      properties: properties
    };

  } catch (error) {
    log('💥 ERREUR LORS DU SCRAPING', { 
      message: error.message,
      stack: error.stack 
    }, 'error');
    
    // Prendre un screenshot d'erreur
    if (page) {
      await takeScreenshot(page, 'ERROR', 'État au moment de l\'erreur');
    }
    
    return { success: false, error: error.message };
  } finally {
    log('🧹 Nettoyage et fermeture du navigateur...', null, 'info');
    await browser.close();
    log('✅ Navigateur fermé', null, 'success');
  }
}

// Fonction pour n8n
async function runForN8n() {
  try {
    const result = await scrapeCentris();
    
    if (result.success) {
      return [{
        json: {
          success: true,
          message: `Scraping réussi: ${result.totalProperties} propriétés trouvées`,
          totalProperties: result.totalProperties,
          htmlFile: result.htmlFile,
          jsonFile: result.jsonFile,
          firstProperties: result.properties.slice(0, 10) // Premières 10 propriétés
        }
      }];
    } else {
      return [{
        json: {
          success: false,
          error: result.error
        }
      }];
    }
  } catch (error) {
    log('💥 Erreur dans runForN8n', { error: error.message }, 'error');
    return [{
      json: {
        success: false,
        error: error.message
      }
    }];
  }
}

// Export pour n8n
module.exports = { runForN8n };

// Exécution directe si pas dans n8n
if (require.main === module) {
  log('🚀 Lancement en mode standalone', null, 'step');
  scrapeCentris().then(result => {
    if (result.success) {
      log('🎉 SUCCÈS COMPLET!', result, 'success');
    } else {
      log('💥 ÉCHEC', result, 'error');
    }
    process.exit(result.success ? 0 : 1);
  }).catch(error => {
    log('💥 ERREUR FATALE', { error: error.message }, 'error');
    process.exit(1);
  });
}
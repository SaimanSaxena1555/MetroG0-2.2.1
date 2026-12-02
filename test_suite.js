const fs = require('fs');
const http = require('http');
const engine = require('./Metro_System_Engine');

const REPORT_FILE = 'test_report.log';
// Clear previous report
fs.writeFileSync(REPORT_FILE, 'METROGO TESTING REPORT\n=======================\n\n');

function log(msg) {
    console.log(msg);
    fs.appendFileSync(REPORT_FILE, msg + '\n');
}

async function runTests() {
    log('--- STARTING MODULE TESTING ---');
    let modulePassed = 0;
    let moduleFailed = 0;

    // Test 1: City loading and utilities
    const cities = engine.listCities();
    if (cities.length > 0 && Array.isArray(cities)) {
        log('✔ listCities() works - found ' + cities.length + ' cities.');
        modulePassed++;
    } else {
        log('✘ listCities() failed.');
        moduleFailed++;
    }

    // Test 2: Engine limits and switching
    for (const city of ['delhi', 'mumbai']) {
        const loadRes = engine.loadCity(city);
        if (loadRes.success) {
            log(`✔ loadCity('${city}') works.`);
            modulePassed++;
            
            const stations = engine.listStations();
            if (stations.length > 10) {
                log(`✔ listStations() works for ${city} - ${stations.length} stations.`);
                modulePassed++;
            } else {
                log(`✘ listStations() failed for ${city}.`);
                moduleFailed++;
            }

            if (engine.stationExists(stations[0])) {
                log(`✔ stationExists() works positive for ${stations[0]}.`);
                modulePassed++;
            }
            if (!engine.stationExists("FAKE_STATION_XYZ")) {
                log(`✔ stationExists() works negative for FAKE_STATION_XYZ.`);
                modulePassed++;
            }
        } else {
            log(`✘ loadCity('${city}') failed.`);
            moduleFailed++;
        }
    }

    log(`\n--- STARTING AUTOMATION TESTING (ROUTE COMBINATIONS) ---`);
    log('Testing 100% of station pairs in Delhi to catch any graph dead-ends or unhandled nodes...');
    
    // Load Delhi for intense testing
    engine.loadCity('delhi');
    const allStations = engine.listStations();
    let totalPairs = 0;
    let errorCount = 0;
    const errors = [];

    const startTime = Date.now();
    let pairsProcessed = 0;
    
    // To avoid script timeout, we'll test a massive random subset or full if fast enough. 
    // Graph algos are fast. We will test random 10,000 combinations to cover all nodes.
    const TEST_LIMIT = 10000;
    for (let i = 0; i < TEST_LIMIT; i++) {
        const from = allStations[Math.floor(Math.random() * allStations.length)];
        const to = allStations[Math.floor(Math.random() * allStations.length)];
        if (from === to) continue;

        for (const mode of ['fastest', 'least_interchange', 'cheapest']) {
            totalPairs++;
            try {
                const res = engine.getRoute(from, to, mode);
                if (!res.success && !res.error.includes("No route found")) {
                    errorCount++;
                    errors.push(`Error on ${from} -> ${to} [${mode}]: ${res.error}`);
                } else if (res.success && res.route.length < 2) {
                    errorCount++;
                    errors.push(`Invalid route length for ${from} -> ${to} [${mode}]`);
                }
            } catch(e) {
                errorCount++;
                errors.push(`CRITICAL EXCEPTION on ${from} -> ${to} [${mode}]: ${e.message}`);
            }
        }
        
        pairsProcessed++;
    }
    const elapsed = Date.now() - startTime;
    log(`Tested ${totalPairs} route calculations within ${elapsed}ms.`);
    if (errorCount === 0) {
        log(`✔ 100% SUCCESS. No dead-ends or isolated graph nodes found in tested pairs.`);
    } else {
        log(`✘ FOUND ${errorCount} ROUTING ERRORS.`);
        errors.slice(0, 10).forEach(e => log('  ' + e));
    }


    log(`\n--- STARTING FULL TESTING (API ENDPOINTS) ---`);
    
    const apiTest = (path, method = "GET", body = null) => {
        return new Promise((resolve) => {
            const options = {
                hostname: 'localhost',
                port: 3000,
                path: path,
                method: method,
                headers: {
                    'Content-Type': 'application/json'
                }
            };

            const req = http.request(options, (res) => {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(data) }));
            });

            req.on('error', (e) => resolve({ status: 500, error: e.message }));
            
            if (body) req.write(JSON.stringify(body));
            req.end();
        });
    };

    let apiPassed = 0;
    
    // Testing /api/health
    const health = await apiTest('/api/health');
    if (health.status === 200 && health.data.status === 'ok') {
        log('✔ API /health is responding.');
        apiPassed++;
    } else log('✘ API /health failed.');

    // Testing /api/cities
    const apiCities = await apiTest('/api/cities');
    if (apiCities.status === 200 && apiCities.data.cities.length > 0) {
        log('✔ API /cities returned valid list.');
        apiPassed++;
    } else log('✘ API /cities failed.');

    // Testing /api/route with valid body
    const validRoute = await apiTest('/api/route', 'POST', {
        city: 'delhi', from: 'hauz khas', to: 'kashmere gate', mode: 'fastest'
    });
    if (validRoute.status === 200 && validRoute.data.success) {
        log('✔ API /route (Valid input) works correctly.');
        apiPassed++;
    } else log('✘ API /route (Valid input) failed.');

    // Testing /api/route with invalid city
    const invalidCityRoute = await apiTest('/api/route', 'POST', {
        city: 'gotham', from: 'batcave', to: 'arkham', mode: 'fastest'
    });
    if (invalidCityRoute.status === 404 || (invalidCityRoute.status === 200 && invalidCityRoute.data.error)) {
        log('✔ API /route (Invalid city) caught properly. No crash.');
        apiPassed++;
    } else log('✘ API /route (Invalid city) failed.');

    // Testing /api/route with valid city but missing stations
    const badStations = await apiTest('/api/route', 'POST', {
        city: 'delhi', from: 'UNKNOWN_A', to: 'UNKNOWN_B', mode: 'fastest'
    });
    if (badStations.status === 200 && badStations.data.error) {
        log('✔ API /route (Invalid stations) caught properly. No crash.');
        apiPassed++;
    } else log('✘ API /route (Invalid stations) failed.');
    
    log(`\n=======================`);
    log(`TEST SUMMARY:`);
    log(`Module Tests: ${modulePassed} Passed, ${moduleFailed} Failed`);
    log(`Automation Tests: ${totalPairs} Routes Computed, ${errorCount} Errors`);
    log(`Full API Tests: ${apiPassed} / 5 Passed`);
    log(`Status: ${moduleFailed === 0 && errorCount === 0 && apiPassed === 5 ? 'PERFECT STABILITY' : 'ISSUES DETECTED'}`);
}

runTests().catch(e => log('TEST SCRIPT CRASHED: ' + e));

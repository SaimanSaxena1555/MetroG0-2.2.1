const fs = require('fs');
const engine = require('./Metro_System_Engine');

function runGlobalTest() {
    console.log("Starting Global Automation Testing over ALL cities...\n");

    const cities = engine.listCities();
    let grandTotalCities = cities.length;
    let grandTotalStations = 0;
    let grandTheoreticalPaths = 0;
    let grandComputedRoutes = 0;
    let grandFailures = 0;

    let report = "# MetroGo Global Automation Testing Report\n\n";
    report += "## Overview\n";
    report += `- Total Cities Processed: ${grandTotalCities}\n\n`;

    const globalStartTime = Date.now();

    for (const city of cities) {
        console.log(`Testing [${city.toUpperCase()}]...`);
        const load = engine.loadCity(city);
        
        if (!load.success) {
            report += `### ❌ City: ${city.toUpperCase()} (FAILED TO LOAD)\n\n`;
            continue;
        }

        const stations = engine.listStations();
        const N = stations.length;
        grandTotalStations += N;

        // Theoretical paths: From every station to every other station (A to B)
        // Modes tested: "fastest", "least_interchange", "cheapest" -> So 3 permutations per pair
        const basePaths = N * (N - 1);
        const totalPermutations = basePaths * 3;
        grandTheoreticalPaths += totalPermutations;

        let computed = 0;
        let failures = 0;
        const errList = [];

        const cityStartTime = Date.now();

        // Warning: This tests literally every single possible combination algorithmically.
        for (let i = 0; i < N; i++) {
            for (let j = 0; j < N; j++) {
                if (i === j) continue;
                
                const from = stations[i];
                const to = stations[j];

                for (const mode of ['fastest', 'least_interchange', 'cheapest']) {
                    try {
                        const res = engine.getRoute(from, to, mode);
                        if (!res.success) {
                            failures++;
                            if (errList.length < 5) errList.push(`${from} -> ${to} [${mode}]: ${res.error}`);
                        }
                        computed++;
                    } catch (e) {
                        failures++;
                        if (errList.length < 5) errList.push(`EXCEPTION: ${from} -> ${to} [${mode}]: ${e.message}`);
                    }
                }
            }
        }

        const cityTime = (Date.now() - cityStartTime) / 1000;
        grandComputedRoutes += computed;
        grandFailures += failures;

        let failureRate = ((failures / totalPermutations) * 100).toFixed(4);

        report += `### 🏙️ City: ${city.toUpperCase()}\n`;
        report += `- **Total Stations:** ${N}\n`;
        report += `- **Theoretical Possible Routes (3 modes):** ${totalPermutations.toLocaleString()}\n`;
        report += `- **Successfully Computed:** ${computed.toLocaleString()}\n`;
        report += `- **Failures:** ${failures}\n`;
        report += `- **Failure Rate:** ${failureRate}%\n`;
        report += `- **Time Taken:** ${cityTime} seconds\n\n`;

        if (failures > 0) {
            report += `  *Sample Errors:*\n`;
            errList.forEach(e => {
                report += `    - ${e}\n`;
            });
            report += "\n";
        }
        
        console.log(`  Done ${city}: ${computed} routes computed in ${cityTime} sec. Failures: ${failures}`);
    }

    const totalTime = (Date.now() - globalStartTime) / 1000;
    const globalFailRate = ((grandFailures / grandTheoreticalPaths) * 100).toFixed(6);

    report += `## 🏁 Final Global Metrics\n`;
    report += `- **Total Cities Integrated:** ${grandTotalCities}\n`;
    report += `- **Total System Stations:** ${grandTotalStations.toLocaleString()}\n`;
    report += `- **Grand Total Routing Combinations Executed:** ${grandTheoreticalPaths.toLocaleString()}\n`;
    report += `- **Grand Total Failures:** ${grandFailures.toLocaleString()}\n`;
    report += `- **System-Wide Failure Rate:** ${globalFailRate}%\n`;
    report += `- **Entire Global Simulation Time:** ${totalTime} seconds\n`;

    fs.writeFileSync('global_test_report.md', report);
    console.log(`\nAll finished! Computed ${grandComputedRoutes} totals routing operations in ${totalTime} seconds.`);
    console.log(`Report written to global_test_report.md`);
}

runGlobalTest();

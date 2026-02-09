import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ImageBackground, Platform, Alert, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { TrendingDown, Calculator, FileText, FileSpreadsheet } from 'lucide-react-native';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { BarChart } from '@/components/BarChart';
import { EmissionsSavedChart } from '@/components/EmissionsSavedChart';
import * as XLSX from 'xlsx';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { Button } from '@/components/Button';
import { CoffeeGroundsRequest, LogisticsEntry } from '@/types';
import { captureRef } from 'react-native-view-shot';
import * as FileSystem from 'expo-file-system/legacy';

const INCINERATION_FACTOR = 0.5698;
const CARBON_EMISSION_FACTOR = 0.26;

export default function AdminCarbon() {
  const { monthlyEmissionsData, totalDistanceTravelled, annualEmissions, logistics, coffeeRequests, totalEmissionsSaved } = useApp();
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const transportChartRef = useRef<View>(null);
  const repurposingChartRef = useRef<View>(null);

  const totalEmissions = totalDistanceTravelled * 0.26;

  const exportToExcel = async () => {
    try {
      setIsExporting(true);
      console.log('Starting Excel export...');

      const wb = XLSX.utils.book_new();

      const summaryData = [
        ['Carbon Calculator Summary'],
        ['Generated on:', new Date().toLocaleString()],
        [''],
        ['Metric', 'Value', 'Unit'],
        ['Total Distance Travelled', totalDistanceTravelled.toFixed(2), 'km'],
        ['Annual CO₂ from Transport', annualEmissions.toFixed(2), 'kg'],
        ['CO₂ Saved from Repurposing', totalEmissionsSaved.toFixed(2), 'kg'],
        ['Total CO₂ Emitted (Current)', totalEmissions.toFixed(2), 'kg'],
        ['Total CO₂ Emitted (Tonnes)', (totalEmissions / 1000).toFixed(2), 'tonnes'],
        ['Carbon Emission Factor', CARBON_EMISSION_FACTOR, 'kg CO₂/km'],
        ['Incineration Emission Factor', INCINERATION_FACTOR, 'kg CO₂/kg'],
      ];
      const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

      const monthlyEmissionsExport = [
        ['Monthly CO₂ Emissions from Transport'],
        [''],
        ['Month-Year', 'Emissions (kg)', 'Distance (km)'],
      ];
      monthlyEmissionsData.forEach((item) => {
        monthlyEmissionsExport.push([
          `${item.month} ${item.year}`,
          item.emissions.toFixed(2),
          (item.emissions / CARBON_EMISSION_FACTOR).toFixed(2),
        ]);
      });
      const wsMonthlyEmissions = XLSX.utils.aoa_to_sheet(monthlyEmissionsExport);
      
      wsMonthlyEmissions['!cols'] = [
        { wch: 15 },
        { wch: 15 },
        { wch: 15 },
      ];
      
      XLSX.utils.book_append_sheet(wb, wsMonthlyEmissions, 'Monthly CO₂ Transport');

      const acceptedRequests = coffeeRequests.filter(
        (r: CoffeeGroundsRequest) => r.status === 'accepted' || r.status === 'partially-accepted'
      );
      const monthsMap: { [key: string]: { saved: number; mass: number; year: number; month: string } } = {};

      acceptedRequests.forEach((request: CoffeeGroundsRequest) => {
        const date = new Date(request.date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const mass = request.hotelResponse?.acceptedMass || 0;
        const saved = mass * INCINERATION_FACTOR;

        if (!monthsMap[monthKey]) {
          const [year, month] = monthKey.split('-');
          monthsMap[monthKey] = {
            saved: 0,
            mass: 0,
            year: parseInt(year),
            month: new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('en-US', {
              month: 'short',
            }),
          };
        }
        monthsMap[monthKey].saved += saved;
        monthsMap[monthKey].mass += mass;
      });

      const monthlyEmissionsSavedExport = [
        ['Monthly CO₂ Emissions Saved from Repurposing'],
        [''],
        ['Month-Year', 'CO₂ Saved (kg)', 'Coffee Grounds Mass (kg)'],
      ];
      Object.values(monthsMap)
        .sort((a, b) => {
          if (a.year !== b.year) return a.year - b.year;
          return (
            new Date(`${a.month} 1, ${a.year}`).getMonth() -
            new Date(`${b.month} 1, ${b.year}`).getMonth()
          );
        })
        .forEach((item) => {
          monthlyEmissionsSavedExport.push([
            `${item.month} ${item.year}`,
            item.saved.toFixed(2),
            item.mass.toFixed(2),
          ]);
        });
      const wsEmissionsSaved = XLSX.utils.aoa_to_sheet(monthlyEmissionsSavedExport);
      
      wsEmissionsSaved['!cols'] = [
        { wch: 15 },
        { wch: 18 },
        { wch: 25 },
      ];
      
      XLSX.utils.book_append_sheet(wb, wsEmissionsSaved, 'Monthly CO₂ Saved');

      const logisticsExport = [
        ['Detailed Logistics Data'],
        [''],
        ['Date', 'Hotel', 'Location', 'Distance (km)', 'CO₂ Emissions (kg)', 'Description'],
      ];
      logistics.forEach((entry: LogisticsEntry) => {
        logisticsExport.push([
          new Date(entry.date).toLocaleString(),
          entry.hotelName || '',
          entry.locationName || '',
          entry.distance.toFixed(2),
          (entry.distance * CARBON_EMISSION_FACTOR).toFixed(2),
          entry.description || '',
        ]);
      });
      const wsLogistics = XLSX.utils.aoa_to_sheet(logisticsExport);
      XLSX.utils.book_append_sheet(wb, wsLogistics, 'Logistics Details');

      const requestsExport = [
        ['Coffee Grounds Requests'],
        [''],
        ['Date', 'Hotel', 'Requested Mass (kg)', 'Accepted Mass (kg)', 'Status', 'CO₂ Saved (kg)'],
      ];
      coffeeRequests.forEach((request: CoffeeGroundsRequest) => {
        const acceptedMass = request.hotelResponse?.acceptedMass || 0;
        const co2Saved = acceptedMass * INCINERATION_FACTOR;
        requestsExport.push([
          new Date(request.date).toLocaleString(),
          request.assignedToHotel || 'N/A',
          request.mass.toFixed(2),
          acceptedMass.toFixed(2),
          request.status,
          co2Saved.toFixed(2),
        ]);
      });
      const wsRequests = XLSX.utils.aoa_to_sheet(requestsExport);
      XLSX.utils.book_append_sheet(wb, wsRequests, 'Coffee Requests');

      const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
      const fileName = `carbon_calculator_${new Date().toISOString().split('T')[0]}.xlsx`;

      if (Platform.OS === 'web') {
        const blob = new Blob(
          [new Uint8Array(atob(wbout).split('').map((c) => c.charCodeAt(0)))],
          { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
        );
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
        Alert.alert('Success', 'Excel file downloaded successfully!');
      } else {
        const file = new File(Paths.document, fileName);
        const bytes = new Uint8Array(
          atob(wbout)
            .split('')
            .map((c) => c.charCodeAt(0))
        );
        file.write(bytes);

        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(file.uri, {
            mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            dialogTitle: 'Export Carbon Calculator Data',
            UTI: 'com.microsoft.excel.xlsx',
          });
        } else {
          Alert.alert('Success', `File saved to: ${file.uri}`);
        }
      }

      console.log('Excel export completed');
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      Alert.alert('Error', 'Failed to export data to Excel. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const exportToPDF = async () => {
    try {
      setIsExportingPDF(true);
      console.log('Starting PDF export...');

      let transportChartBase64 = '';
      let repurposingChartBase64 = '';

      try {
        if (transportChartRef.current) {
          const uri = await captureRef(transportChartRef, {
            format: 'png',
            quality: 1,
          });
          transportChartBase64 = await FileSystem.readAsStringAsync(uri, {
            encoding: 'base64',
          });
          console.log('Transport chart captured successfully');
        }
      } catch (error) {
        console.error('Error capturing transport chart:', error);
      }

      try {
        if (repurposingChartRef.current) {
          const uri = await captureRef(repurposingChartRef, {
            format: 'png',
            quality: 1,
          });
          repurposingChartBase64 = await FileSystem.readAsStringAsync(uri, {
            encoding: 'base64',
          });
          console.log('Repurposing chart captured successfully');
        }
      } catch (error) {
        console.error('Error capturing repurposing chart:', error);
      }

      const acceptedRequests = coffeeRequests.filter(
        (r: CoffeeGroundsRequest) => r.status === 'accepted' || r.status === 'partially-accepted'
      );
      const monthsMap: { [key: string]: { saved: number; mass: number; year: number; month: string } } = {};

      acceptedRequests.forEach((request: CoffeeGroundsRequest) => {
        const date = new Date(request.date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const mass = request.hotelResponse?.acceptedMass || 0;
        const saved = mass * INCINERATION_FACTOR;

        if (!monthsMap[monthKey]) {
          const [year, month] = monthKey.split('-');
          monthsMap[monthKey] = {
            saved: 0,
            mass: 0,
            year: parseInt(year),
            month: new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('en-US', {
              month: 'short',
            }),
          };
        }
        monthsMap[monthKey].saved += saved;
        monthsMap[monthKey].mass += mass;
      });

      const emissionsSavedData = Object.values(monthsMap)
        .sort((a, b) => {
          if (a.year !== b.year) return a.year - b.year;
          return (
            new Date(`${a.month} 1, ${a.year}`).getMonth() -
            new Date(`${b.month} 1, ${b.year}`).getMonth()
          );
        });

      const totalTransportEmissions = monthlyEmissionsData.reduce((sum, item) => sum + item.emissions, 0);
      const totalRepurposingSaved = emissionsSavedData.reduce((sum, item) => sum + item.saved, 0);
      const avgMonthlyTransport = monthlyEmissionsData.length > 0 ? totalTransportEmissions / monthlyEmissionsData.length : 0;
      const avgMonthlySaved = emissionsSavedData.length > 0 ? totalRepurposingSaved / emissionsSavedData.length : 0;

      const transportChartImage = transportChartBase64 
        ? `<img src="data:image/png;base64,${transportChartBase64}" style="width: 100%; max-width: 280px; height: auto; display: block; margin: 0 auto;" />`
        : '<div style="text-align: center; color: #999; padding: 40px 20px;">Chart not available</div>';

      const repurposingChartImage = repurposingChartBase64
        ? `<img src="data:image/png;base64,${repurposingChartBase64}" style="width: 100%; max-width: 280px; height: auto; display: block; margin: 0 auto;" />`
        : '<div style="text-align: center; color: #999; padding: 40px 20px;">Chart not available</div>';

      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
              * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
              }
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                padding: 40px;
                background: #fff;
                color: #333;
              }
              .header {
                text-align: center;
                margin-bottom: 40px;
                padding-bottom: 20px;
                border-bottom: 3px solid #8B4513;
              }
              .header h1 {
                font-size: 32px;
                color: #8B4513;
                margin-bottom: 10px;
              }
              .header p {
                color: #666;
                font-size: 14px;
              }
              .summary-cards {
                display: flex;
                justify-content: space-between;
                margin-bottom: 40px;
                gap: 20px;
              }
              .summary-card {
                flex: 1;
                background: linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%);
                padding: 20px;
                border-radius: 12px;
                text-align: center;
                border: 2px solid #ddd;
              }
              .summary-card h3 {
                font-size: 12px;
                color: #666;
                text-transform: uppercase;
                margin-bottom: 10px;
                letter-spacing: 0.5px;
              }
              .summary-card .value {
                font-size: 28px;
                font-weight: bold;
                color: #333;
              }
              .chart-section {
                margin-bottom: 25px;
                page-break-inside: avoid;
              }
              .chart-title {
                font-size: 16px;
                font-weight: bold;
                color: #333;
                margin-bottom: 10px;
                padding-bottom: 6px;
                border-bottom: 2px solid #eee;
              }
              .chart-container {
                background: #f9fafb;
                padding: 12px;
                border-radius: 8px;
                border: 2px solid #e5e7eb;
                margin-bottom: 12px;
                box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
                text-align: center;
              }
              .chart-container img {
                border-radius: 6px;
              }
              .description {
                background: #f9f9f9;
                padding: 12px;
                border-radius: 6px;
                border-left: 3px solid #8B4513;
                line-height: 1.5;
                font-size: 12px;
                color: #444;
                page-break-inside: avoid;
              }
              .description p {
                margin-bottom: 6px;
              }
              .description p:last-child {
                margin-bottom: 0;
              }
              .description strong {
                color: #8B4513;
              }
              .footer {
                margin-top: 60px;
                padding-top: 20px;
                border-top: 2px solid #eee;
                text-align: center;
                color: #555;
                font-size: 11px;
              }
              @media print {
                body {
                  padding: 20px;
                }
                .chart-section {
                  page-break-inside: avoid;
                }
              }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Carbon Emissions Report</h1>
              <p>Generated on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>

            <div class="summary-cards">
              <div class="summary-card">
                <h3>Total Distance</h3>
                <div class="value">${totalDistanceTravelled.toFixed(1)} km</div>
              </div>
              <div class="summary-card">
                <h3>CO₂ from Transport</h3>
                <div class="value">${(totalTransportEmissions / 1000).toFixed(2)} t</div>
              </div>
              <div class="summary-card">
                <h3>CO₂ Saved</h3>
                <div class="value">${(totalEmissionsSaved / 1000).toFixed(2)} t</div>
              </div>
            </div>

            <div class="chart-section">
              <h2 class="chart-title">Monthly CO₂ Emissions from Transport</h2>
              <div class="chart-container">
                ${transportChartImage}
              </div>
              <div class="description">
                <p><strong>Carbon emissions from transport:</strong> During the reporting period, the company generated Scope 1 and Scope 3 greenhouse gas emissions from the transportation of coffee grounds. Emissions from fuel consumption in delivery vehicles amounted to approximately <strong>${(totalTransportEmissions / 1000).toFixed(2)} tonnes of CO₂e</strong> (average monthly: <strong>${(avgMonthlyTransport / 1000).toFixed(2)} tonnes</strong>). The company is exploring efficient routing and electric vehicles to reduce transport emissions.</p>
              </div>
            </div>

            <div class="chart-section">
              <h2 class="chart-title">Monthly CO₂ Emissions Saved from Repurposing Coffee Grounds</h2>
              <div class="chart-container">
                ${repurposingChartImage}
              </div>
              <div class="description">
                <p><strong>Carbon emissions saved from repurposing coffee grounds:</strong> The company implemented an initiative to repurpose coffee grounds into bio-based materials, avoiding landfill disposal. This practice resulted in an estimated reduction of <strong>${(totalRepurposingSaved / 1000).toFixed(2)} tonnes of CO₂e</strong> (average monthly: <strong>${(avgMonthlySaved / 1000).toFixed(2)} tonnes</strong>) by preventing methane emissions and displacing conventional fertilisers.</p>
              </div>
            </div>

            <div class="footer">
              <p>This report was automatically generated by the Carbon Calculator system.</p>
              <p>For questions or clarifications, please contact the sustainability team.</p>
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      console.log('PDF generated at:', uri);

      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.href = uri;
        link.download = `carbon_report_${new Date().toISOString().split('T')[0]}.pdf`;
        link.click();
        Alert.alert('Success', 'PDF report downloaded successfully!');
      } else {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: 'Export Carbon Report',
            UTI: 'com.adobe.pdf',
          });
        } else {
          Alert.alert('Success', `PDF saved to: ${uri}`);
        }
      }

      console.log('PDF export completed');
    } catch (error) {
      console.error('Error exporting to PDF:', error);
      Alert.alert('Error', 'Failed to export PDF report. Please try again.');
    } finally {
      setIsExportingPDF(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Carbon Calculator',
          headerStyle: {
            backgroundColor: theme.colors.card,
          },
          headerTitleStyle: {
            fontWeight: '600' as const,
            fontSize: 17,
            color: theme.colors.text,
          },
        }}
      />
      <ImageBackground
        source={{ uri: 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=800' }}
        style={styles.background}
        imageStyle={styles.backgroundImage}
      >
        <View style={styles.overlay}>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <TrendingDown size={32} color={theme.colors.warning} />
                <Text style={styles.statValue}>{totalDistanceTravelled.toFixed(1)} km</Text>
                <Text style={styles.statLabel}>Total Distance</Text>
              </View>
              <View style={styles.statCard}>
                <TrendingDown size={32} color={theme.colors.error} />
                <Text style={styles.statValue}>{annualEmissions.toFixed(1)} kg</Text>
                <Text style={styles.statLabel}>Annual CO₂ Transport</Text>
              </View>
              <View style={styles.statCard}>
                <TrendingDown size={32} color={theme.colors.success} />
                <Text style={styles.statValue}>{totalEmissionsSaved.toFixed(1)} kg</Text>
                <Text style={styles.statLabel}>CO₂ Saved</Text>
              </View>
            </View>

            <View style={styles.section}>
              <View style={styles.chartWrapper} ref={transportChartRef} collapsable={false}>
                <BarChart data={monthlyEmissionsData} allLogistics={logistics} />
              </View>
            </View>

            <View style={styles.section}>
              <View style={styles.chartWrapper} ref={repurposingChartRef} collapsable={false}>
                <EmissionsSavedChart data={coffeeRequests} />
              </View>
            </View>

            <View style={styles.exportButtonsContainer}>
              <Button
                title="Download Excel"
                onPress={exportToExcel}
                disabled={isExporting || isExportingPDF}
                style={styles.downloadReportButton}
              >
                <View style={styles.downloadButtonContent}>
                  {isExporting ? (
                    <ActivityIndicator size="small" color="#1D6F42" />
                  ) : (
                    <FileSpreadsheet size={24} color="#1D6F42" />
                  )}
                  <Text style={styles.downloadButtonText}>
                    {isExporting ? 'Generating...' : 'Export to Excel'}
                  </Text>
                </View>
              </Button>

              <Button
                title="Download PDF"
                onPress={exportToPDF}
                disabled={isExporting || isExportingPDF}
                style={styles.downloadPDFButton}
              >
                <View style={styles.downloadButtonContent}>
                  {isExportingPDF ? (
                    <ActivityIndicator size="small" color="#8B4513" />
                  ) : (
                    <FileText size={24} color="#8B4513" />
                  )}
                  <Text style={styles.downloadPDFButtonText}>
                    {isExportingPDF ? 'Generating...' : 'Export to PDF'}
                  </Text>
                </View>
              </Button>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Carbon Calculator</Text>
              <View style={styles.calculatorCard}>
                <View style={styles.calculatorHeader}>
                  <Calculator size={32} color={theme.colors.primary} />
                  <Text style={styles.calculatorTitle}>CO₂ Emissions</Text>
                </View>

                <View style={styles.calculatorDisplay}>
                  <View style={styles.displayRow}>
                    <Text style={styles.displayLabel}>Total Distance Travelled</Text>
                    <Text style={styles.displayValue}>{totalDistanceTravelled.toFixed(2)} km</Text>
                  </View>
                  <View style={styles.displayDivider} />
                  <View style={styles.displayRow}>
                    <Text style={styles.displayLabel}>Carbon Emission Factor</Text>
                    <Text style={styles.displayValue}>0.26 kg CO₂/km</Text>
                  </View>
                  <View style={styles.displayDivider} />
                  <View style={styles.displayRow}>
                    <Text style={styles.displayLabel}>Calculation</Text>
                    <Text style={styles.calculationText}>
                      {totalDistanceTravelled.toFixed(2)} × 0.26
                    </Text>
                  </View>
                </View>

                <View style={styles.calculatorResult}>
                  <Text style={styles.resultLabel}>Total CO₂ Emitted from Transport</Text>
                  <Text style={styles.resultValue}>{totalEmissions.toFixed(2)} kg</Text>
                  <Text style={styles.resultEquivalent}>
                    ≈ {(totalEmissions / 1000).toFixed(2)} tonnes
                  </Text>
                </View>

                <View style={styles.calculatorNote}>
                  <Text style={styles.noteText}>
                    This calculation is automatically updated based on the distance travelled entered by logistics.
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </ImageBackground>
    </>
  );
}

const styles = StyleSheet.create({
  exportButtonsContainer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginVertical: theme.spacing.lg,
  },
  downloadReportButton: {
    flex: 1,
    backgroundColor: '#E8F5E9',
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    marginVertical: 0,
    marginHorizontal: 0,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 2,
    borderColor: '#1D6F42',
  },
  downloadPDFButton: {
    flex: 1,
    backgroundColor: '#FFF3E0',
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    marginVertical: 0,
    marginHorizontal: 0,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 2,
    borderColor: '#8B4513',
  },
  downloadButtonContent: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  downloadButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: '#1D6F42',
    letterSpacing: 0.3,
  },
  downloadPDFButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: '#8B4513',
    letterSpacing: 0.3,
  },
  background: {
    flex: 1,
  },
  backgroundImage: {
    opacity: 0.15,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(245, 239, 231, 0.9)',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: theme.spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
    flexWrap: 'wrap',
  },
  statCard: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  statValue: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  statLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  chartWrapper: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  calculatorCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 6,
  },
  calculatorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xl,
    paddingBottom: theme.spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.borderLight,
  },
  calculatorTitle: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  calculatorDisplay: {
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  displayRow: {
    paddingVertical: theme.spacing.sm,
  },
  displayLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  displayValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  displayDivider: {
    height: 1,
    backgroundColor: theme.colors.borderLight,
    marginVertical: theme.spacing.sm,
  },
  calculationText: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.primary,
    fontFamily: 'monospace' as const,
  },
  calculatorResult: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.xl,
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  resultLabel: {
    fontSize: theme.fontSize.md,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  resultValue: {
    fontSize: 36,
    fontWeight: theme.fontWeight.bold,
    color: '#FFFFFF',
    marginBottom: theme.spacing.xs,
    fontFamily: 'monospace' as const,
  },
  resultEquivalent: {
    fontSize: theme.fontSize.md,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  calculatorNote: {
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.secondary,
  },
  noteText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
});

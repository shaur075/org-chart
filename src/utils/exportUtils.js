import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import PptxGenJS from 'pptxgenjs';
import { Document, Packer, Paragraph, TextRun, ImageRun } from 'docx';
import { saveAs } from 'file-saver';
import { toPng } from 'html-to-image';

// Helper function to calculate actual chart bounds from nodes
export const calculateChartBounds = (nodes) => {
    if (!nodes || nodes.length === 0) {
        return { minX: 0, minY: 0, maxX: 1200, maxY: 800, width: 1200, height: 800 };
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    nodes.forEach(node => {
        // Use positionAbsolute if available (for precise bounds including parent/child relationships)
        const pos = node.positionAbsolute || node.position;
        if (pos) {
            const x = pos.x;
            const y = pos.y;
            const width = node.width || node.measured?.width || (node.type === 'text' ? 200 : 280);
            const height = node.height || node.measured?.height || (node.type === 'text' ? 150 : 200);

            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x + width);
            maxY = Math.max(maxY, y + height);
        }
    });

    return {
        minX,
        minY,
        maxX,
        maxY,
        width: maxX - minX,
        height: maxY - minY
    };
};

export const exportToPNG = async (elementId, nodes, fileName = 'org-chart.png') => {
    const element = document.getElementById(elementId);
    if (!element) {
        alert("Chart element not found!");
        return;
    }

    try {
        // Hide instruction panel before export
        const instructionPanel = element.querySelector('.instruction-panel');
        const originalDisplay = instructionPanel ? instructionPanel.style.display : '';
        if (instructionPanel) {
            instructionPanel.style.display = 'none';
        }

        const dataUrl = await toPng(element, {
            cacheBust: true,
            backgroundColor: '#ffffff',
            filter: (node) => {
                // Exclude React Flow controls and panels
                if (node.classList) {
                    return !node.classList.contains('react-flow__controls') &&
                        !node.classList.contains('react-flow__minimap') &&
                        !node.classList.contains('react-flow__attribution') &&
                        !node.classList.contains('react-flow__background') &&
                        !node.classList.contains('instruction-panel');
                }
                return true;
            },
            width: element.scrollWidth,
            height: element.scrollHeight,
            pixelRatio: 2
        });

        // Restore instruction panel
        if (instructionPanel) {
            instructionPanel.style.display = originalDisplay;
        }

        // Download the image
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        link.click();
    } catch (err) {
        console.error("PNG Export Error:", err);
        alert("Failed to export PNG. Error: " + err.message);
    }
};

export const exportToPDF = async (elementId, nodes, fileName = 'org-chart.pdf') => {
    const element = document.getElementById(elementId);
    if (!element) {
        alert("Chart element not found!");
        return;
    }

    try {
        // Hide instruction panel
        const instructionPanel = element.querySelector('.instruction-panel');
        const originalDisplay = instructionPanel ? instructionPanel.style.display : '';
        if (instructionPanel) {
            instructionPanel.style.display = 'none';
        }

        const dataUrl = await toPng(element, {
            cacheBust: true,
            backgroundColor: '#ffffff',
            filter: (node) => {
                if (node.classList) {
                    return !node.classList.contains('react-flow__controls') &&
                        !node.classList.contains('react-flow__minimap') &&
                        !node.classList.contains('react-flow__attribution') &&
                        !node.classList.contains('react-flow__background') &&
                        !node.classList.contains('instruction-panel');
                }
                return true;
            },
            width: element.scrollWidth,
            height: element.scrollHeight,
            pixelRatio: 2
        });

        // Restore instruction panel
        if (instructionPanel) {
            instructionPanel.style.display = originalDisplay;
        }

        // Create PDF with the image
        const img = new Image();
        img.src = dataUrl;
        img.onload = () => {
            const pdf = new jsPDF({
                orientation: img.width > img.height ? 'landscape' : 'portrait',
                unit: 'px',
                format: [img.width, img.height]
            });
            pdf.addImage(dataUrl, 'PNG', 0, 0, img.width, img.height);
            pdf.save(fileName);
        };
    } catch (err) {
        console.error("PDF Export Error:", err);
        alert("Failed to export PDF. Error: " + err.message);
    }
};

export const exportToDOCX = async (elementId, nodes) => {
    try {
        const element = document.getElementById(elementId);
        if (!element) {
            alert("Chart element not found!");
            return;
        }

        // Hide instruction panel
        const instructionPanel = element.querySelector('.instruction-panel');
        const originalDisplay = instructionPanel ? instructionPanel.style.display : '';
        if (instructionPanel) {
            instructionPanel.style.display = 'none';
        }

        const dataUrl = await toPng(element, {
            cacheBust: true,
            backgroundColor: '#ffffff',
            filter: (node) => {
                if (node.classList) {
                    return !node.classList.contains('react-flow__controls') &&
                        !node.classList.contains('react-flow__minimap') &&
                        !node.classList.contains('react-flow__attribution') &&
                        !node.classList.contains('react-flow__background') &&
                        !node.classList.contains('instruction-panel');
                }
                return true;
            },
            width: element.scrollWidth,
            height: element.scrollHeight,
            pixelRatio: 2
        });

        // Restore instruction panel
        if (instructionPanel) {
            instructionPanel.style.display = originalDisplay;
        }

        const doc = new Document({
            sections: [{
                properties: {},
                children: [
                    new Paragraph({
                        children: [
                            new ImageRun({
                                data: Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0)),
                                transformation: {
                                    width: 600,
                                    height: 400,
                                },
                            }),
                        ],
                    }),
                ],
            }],
        });

        const blob = await Packer.toBlob(doc);
        saveAs(blob, "OrgChart.docx");

    } catch (error) {
        console.error("Error exporting to DOCX:", error);
        alert("Failed to export DOCX. Error: " + error.message);
    }
};



export const exportToPPTX = async (elementId, nodes, edges, loadedCostPercentage = 125, layoutDirection = 'TB') => {
    try {
        if (!nodes || nodes.length === 0) {
            alert("No nodes to export!");
            return;
        }

        const pptx = new PptxGenJS();

        // Helper to sanitize text (remove control characters)
        const sanitizeText = (text) => {
            if (!text) return '';
            return text.toString().replace(/[\x00-\x09\x0B-\x1F\x7F]/g, '');
        };

        // Calculate bounds to set slide size
        const bounds = calculateChartBounds(nodes);
        const padding = 50; // pixels

        // Spacing Factor to spread nodes out and prevent overlap
        // Since we are forcing large boxes (320x280), we need to scale the layout coordinates
        const spacingFactor = 2.5;

        const widthPx = (bounds.width * spacingFactor) + (padding * 2);
        const heightPx = (bounds.height * spacingFactor) + (padding * 2);

        // Convert to inches (96 DPI approximation)
        // Ensure minimum slide size (e.g. 10x5.625) to avoid tiny slides for single nodes
        let chartWidthIn = Math.max(10, widthPx / 96);
        let chartHeightIn = Math.max(5.625, heightPx / 96);

        // Define Custom Layout to fit the chart exactly (Dynamic Slide Size)
        pptx.defineLayout({ name: 'CUSTOM_LAYOUT', width: chartWidthIn, height: chartHeightIn });
        pptx.layout = 'CUSTOM_LAYOUT';

        const slide = pptx.addSlide();

        // Offset to center/place chart in slide (accounting for minX/minY)
        const offsetX = padding - (bounds.minX * spacingFactor);
        const offsetY = padding - (bounds.minY * spacingFactor);

        // Helper to convert px to inches (No scaling needed as we resized the slide)
        const pxToIn = (px) => parseFloat((px / 96).toFixed(2));

        // Helper for raw inches scaling (No scaling needed)
        const scaleIn = (val) => parseFloat(val.toFixed(2));

        // Helper to get initials
        const getInitials = (fullName) => {
            if (!fullName) return '?';
            const parts = fullName.split(' ').filter(p => p.length > 0);
            if (parts.length === 0) return '?';
            if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
            return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
        };

        // Helper to format currency
        const formatCurrency = (val) => {
            return new Intl.NumberFormat('en-US', { style: 'decimal', maximumFractionDigits: 0 }).format(val);
        };

        // --- Cost Calculation Logic ---
        let showCostPanel = false;
        let totalMonthlyAsIs = 0;
        let totalMonthlyOptimized = 0;
        let hasRedundancy = false;

        nodes.forEach(node => {
            if (node.data.showSalary) showCostPanel = true;

            const salaryStr = node.data.salary;
            let monthlyAmount = 0;

            if (salaryStr) {
                let cleanStr = salaryStr.toString().replace(/[$,]/g, '').toLowerCase();
                let multiplier = 1;
                if (cleanStr.includes('k')) {
                    multiplier = 1000;
                    cleanStr = cleanStr.replace('k', '');
                }
                const amount = parseFloat(cleanStr);
                if (!isNaN(amount)) {
                    monthlyAmount = amount * multiplier;
                }
            }

            totalMonthlyAsIs += monthlyAmount;

            const isRedundant = node.data.redundant && (node.data.redundant.toString().toUpperCase() === 'Y' || node.data.redundant.toString().toUpperCase() === 'YES');
            if (isRedundant) {
                hasRedundancy = true;
            } else {
                totalMonthlyOptimized += monthlyAmount;
            }
        });

        const calculateMetrics = (monthly) => {
            const annual = monthly * 12;
            const fullyLoaded = annual * (loadedCostPercentage / 100);
            return { monthly, annual, fullyLoaded };
        };

        const costs = {
            asIs: calculateMetrics(totalMonthlyAsIs),
            optimized: calculateMetrics(totalMonthlyOptimized),
            hasRedundancy
        };

        // --- Draw Cost Panel (Top Left) using Table ---
        if (showCostPanel) {
            const panelX = 0.2;
            const panelY = 0.2;
            const panelW = costs.hasRedundancy ? 5.5 : 3.5; // Slightly wider for table

            // Define Table Rows
            const rows = [];

            // Header Row
            rows.push([
                { text: "Cost Analysis", options: { colspan: costs.hasRedundancy ? 2 : 1, bold: true, align: 'center', fill: 'f1f5f9', color: '334155' } }
            ]);

            // Sub-headers
            if (costs.hasRedundancy) {
                rows.push([
                    { text: "As-Is", options: { bold: true, align: 'center', fill: 'ffffff', color: '334155', underline: true } },
                    { text: "Excl. Redundant", options: { bold: true, align: 'center', fill: 'ffffff', color: '16a34a', underline: true } }
                ]);
            }

            // Monthly Row
            const monthlyRow = [
                { text: `Monthly: ${formatCurrency(costs.asIs.monthly)}`, options: { align: 'left', fill: 'ffffff', color: '1e293b' } }
            ];
            if (costs.hasRedundancy) {
                monthlyRow.push({ text: `Monthly: ${formatCurrency(costs.optimized.monthly)}`, options: { align: 'left', fill: 'ffffff', color: '1e293b' } });
            }
            rows.push(monthlyRow);

            // Annual Row
            const annualRow = [
                { text: `Annual: ${formatCurrency(costs.asIs.annual)}`, options: { align: 'left', fill: 'ffffff', color: '16a34a', bold: true } }
            ];
            if (costs.hasRedundancy) {
                annualRow.push({ text: `Annual: ${formatCurrency(costs.optimized.annual)}`, options: { align: 'left', fill: 'ffffff', color: '16a34a', bold: true } });
            }
            rows.push(annualRow);

            // Fully Loaded Row
            const loadedRow = [
                { text: `Fully Loaded: ${formatCurrency(costs.asIs.fullyLoaded)}`, options: { align: 'left', fill: 'ffffff', color: '2563eb', bold: true } }
            ];
            if (costs.hasRedundancy) {
                loadedRow.push({ text: `Fully Loaded: ${formatCurrency(costs.optimized.fullyLoaded)}`, options: { align: 'left', fill: 'ffffff', color: '2563eb', bold: true } });
            }
            rows.push(loadedRow);

            // Add Table
            slide.addTable(rows, {
                x: panelX,
                y: panelY,
                w: scaleIn(panelW),
                colW: costs.hasRedundancy ? [scaleIn(2.25), scaleIn(2.25)] : [scaleIn(3.5)],
                fontSize: 10,
                border: { pt: 1, color: 'e2e8f0' },
                autoPage: false
            });
        }

        // 1. Draw Edges (Connectors) first so they are behind nodes
        if (edges) {
            edges.forEach(edge => {
                const sourceNode = nodes.find(n => n.id === edge.source);
                const targetNode = nodes.find(n => n.id === edge.target);

                if (sourceNode && targetNode) {
                    // Use positionAbsolute for correct global coordinates
                    const sPos = sourceNode.positionAbsolute || sourceNode.position;
                    const tPos = targetNode.positionAbsolute || targetNode.position;

                    // Apply Spacing Factor to coordinates
                    const sX = (sPos.x * spacingFactor) + offsetX;
                    const sY = (sPos.y * spacingFactor) + offsetY;
                    const sW = sourceNode.width || 320;
                    const sH = sourceNode.height || 280;

                    const tX = (tPos.x * spacingFactor) + offsetX;
                    const tY = (tPos.y * spacingFactor) + offsetY;
                    const tW = targetNode.width || 320;
                    const tH = targetNode.height || 280;

                    let startX, startY, endX, endY;

                    if (layoutDirection === 'LR') {
                        // Horizontal Layout: Right Center -> Left Center
                        startX = sX + sW;
                        startY = sY + (sH / 2);
                        endX = tX;
                        endY = tY + (tH / 2);
                    } else {
                        // Vertical Layout: Bottom Center -> Top Center
                        startX = sX + (sW / 2);
                        startY = sY + sH;
                        endX = tX + (tW / 2);
                        endY = tY;
                    }

                    // Simple Elbow Logic
                    const lineColor = '334155'; // Darker Slate for visibility
                    const lineWidth = 1.5; // Fixed width 1.5pt
                    const p = (val) => parseFloat(pxToIn(val).toFixed(2));

                    if (layoutDirection === 'LR') {
                        // Horizontal Elbow: Horizontal -> Vertical -> Horizontal
                        const midX = startX + (endX - startX) / 2;

                        // Segment 1: Horizontal from Source
                        const seg1X = Math.min(startX, midX);
                        const seg1W = Math.abs(midX - startX);
                        if (seg1W > 0) {
                            slide.addShape('line', {
                                x: p(seg1X), y: p(startY),
                                w: p(seg1W), h: 0,
                                line: { color: lineColor, width: lineWidth }
                            });
                        }

                        // Segment 2: Vertical
                        const seg2Y = Math.min(startY, endY);
                        const seg2H = Math.abs(endY - startY);
                        if (seg2H > 0) {
                            slide.addShape('line', {
                                x: p(midX), y: p(seg2Y),
                                w: 0, h: p(seg2H),
                                line: { color: lineColor, width: lineWidth }
                            });
                        }

                        // Segment 3: Horizontal to Target
                        const seg3X = Math.min(midX, endX);
                        const seg3W = Math.abs(endX - midX);
                        if (seg3W > 0) {
                            slide.addShape('line', {
                                x: p(seg3X), y: p(endY),
                                w: p(seg3W), h: 0,
                                line: { color: lineColor, width: lineWidth }
                            });
                        }

                    } else {
                        // Vertical Elbow: Vertical -> Horizontal -> Vertical
                        const midY = startY + (endY - startY) / 2;

                        // Segment 1: Vertical down from Source
                        const seg1Y = Math.min(startY, midY);
                        const seg1H = Math.abs(midY - startY);
                        if (seg1H > 0) {
                            slide.addShape('line', {
                                x: p(startX), y: p(seg1Y),
                                w: 0, h: p(seg1H),
                                line: { color: lineColor, width: lineWidth }
                            });
                        }

                        // Segment 2: Horizontal across
                        const seg2X = Math.min(startX, endX);
                        const seg2W = Math.abs(endX - startX);
                        if (seg2W > 0) {
                            slide.addShape('line', {
                                x: p(seg2X), y: p(midY),
                                w: p(seg2W), h: 0,
                                line: { color: lineColor, width: lineWidth }
                            });
                        }

                        // Segment 3: Vertical down to Target
                        const seg3Y = Math.min(midY, endY);
                        const seg3H = Math.abs(endY - midY);
                        if (seg3H > 0) {
                            slide.addShape('line', {
                                x: p(endX), y: p(seg3Y),
                                w: 0, h: p(seg3H),
                                line: { color: lineColor, width: lineWidth }
                            });
                        }
                    }
                }
            });
        }

        // 2. Draw Nodes
        nodes.forEach(node => {
            // Use positionAbsolute for correct global coordinates
            const pos = node.positionAbsolute || node.position;

            // Apply Spacing Factor to coordinates
            const x = pxToIn((pos.x * spacingFactor) + offsetX);
            const y = pxToIn((pos.y * spacingFactor) + offsetY);

            const w = Math.max(0.01, pxToIn(node.width || 320)); // Increased width
            // Increase default height to accommodate spacing and wrapping
            const h = Math.max(0.01, pxToIn(node.height || 280)); // Increased height

            // Determine styling based on data
            const isVacant = !node.data.name || node.data.name.toLowerCase() === 'vacant';
            const isRedundant = node.data.redundant && (node.data.redundant.toString().toUpperCase() === 'Y');

            // Default Styles (Matching CustomNode.jsx & index.css)
            let fillColor = 'f0f2f5';
            if (!isVacant) fillColor = 'FFFFFF';

            let borderColor = '333333';
            let borderType = 'solid';
            let borderWidth = 2; // Fixed width 2pt

            let avatarBg = '2563eb';
            let avatarText = 'FFFFFF';

            if (isVacant) {
                fillColor = 'f0f2f5';
                borderColor = '666666';
                borderType = 'dash';
                borderWidth = 2;
                avatarBg = 'e2e8f0';
            } else if (isRedundant) {
                borderColor = 'FF0000';
                borderWidth = 3;
            }

            // Main Box - Simplified to standard rect, no shadow
            slide.addShape('rect', {
                x: x, y: y, w: w, h: h,
                fill: { color: fillColor },
                line: { color: borderColor, width: borderWidth, dashType: borderType },
                rectRadius: 0.1 // Rounded corners
            });

            // Avatar Circle (Top Left)
            const avatarSizePx = 50;
            const avatarSizeIn = pxToIn(avatarSizePx);
            const avatarX = x + pxToIn(15);
            const avatarY = y - pxToIn(25);

            // Use rounded rect instead of oval
            slide.addShape('rect', {
                x: avatarX, y: avatarY, w: Math.max(0.01, avatarSizeIn), h: Math.max(0.01, avatarSizeIn),
                fill: { color: avatarBg },
                line: { color: 'FFFFFF', width: 2 },
                rectRadius: 1 // Fully rounded
            });

            // Initials inside Avatar
            const initials = isVacant ? '?' : getInitials(node.data.name);
            const avatarFontSize = 12; // Fixed 12pt
            slide.addText(sanitizeText(initials), {
                x: avatarX, y: avatarY, w: avatarSizeIn, h: avatarSizeIn,
                fontSize: avatarFontSize,
                bold: true,
                align: 'center',
                valign: 'middle',
                color: isVacant ? '64748b' : avatarText,
                margin: 0
            });

            // Text Positioning Constants (Relative to Node Top)
            // Increased spacing to avoid jumbling
            const nameY = pxToIn(40);
            const desigY = pxToIn(90); // +50px
            const bandY = pxToIn(140); // +50px
            const salaryLineY = pxToIn(185);
            const salaryY = pxToIn(190); // +50px

            // Name
            const nameFontSize = 14; // Fixed 14pt
            slide.addText(sanitizeText(node.data.name) || 'Vacant', {
                x: x, y: y + nameY, w: w, h: scaleIn(0.3),
                fontSize: nameFontSize,
                bold: true,
                align: 'center',
                valign: 'top',
                color: '1e293b',
                wrap: false,
                shrinkText: true,
                margin: 0 // Maximize space
            });

            // Designation
            const desigFontSize = 11; // Fixed 11pt
            slide.addText(sanitizeText(node.data.designation) || '', {
                x: x, y: y + desigY, w: w, h: scaleIn(0.4), // Increased height 0.3 -> 0.4
                fontSize: desigFontSize,
                color: '64748b',
                align: 'center',
                valign: 'top',
                wrap: false,
                shrinkText: true,
                margin: 0
            });

            // Band (if exists)
            if (node.data.band) {
                const bandFontSize = 11; // Fixed 11pt
                slide.addText(`Band: ${sanitizeText(node.data.band)}`, {
                    x: x, y: y + bandY, w: w, h: scaleIn(0.3),
                    fontSize: bandFontSize,
                    color: '64748b',
                    align: 'center',
                    valign: 'top',
                    wrap: false,
                    shrinkText: true,
                    margin: 0
                });
            }

            // Salary (if shown)
            if (node.data.showSalary && node.data.salary) {
                // Separator line
                slide.addShape('line', {
                    x: x + pxToIn(20), y: y + salaryLineY, w: Math.max(0.01, w - pxToIn(40)), h: 0,
                    line: { color: 'e2e8f0', width: 1 }
                });

                const salaryFontSize = 11; // Fixed 11pt
                slide.addText(sanitizeText(node.data.salary), {
                    x: x, y: y + salaryY, w: w, h: scaleIn(0.3),
                    fontSize: salaryFontSize,
                    color: '2563eb',
                    bold: true,
                    align: 'center',
                    valign: 'top',
                    wrap: false,
                    shrinkText: true,
                    margin: 0
                });
            }

            // Custom Fields (simplified for PPTX space)
            // ... (omitted for brevity, can add if needed)
        });

        await pptx.writeFile({ fileName: 'OrgChart_Editable.pptx' });
    } catch (error) {
        console.error("Error exporting to PPTX:", error);
        alert("Failed to export PPTX. Error: " + error.message);
    }
};



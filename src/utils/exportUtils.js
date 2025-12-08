import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import PptxGenJS from 'pptxgenjs';
import { Document, Packer, Paragraph, TextRun, ImageRun } from 'docx';
import { saveAs } from 'file-saver';
import { toPng } from 'html-to-image';

// Helper function to calculate actual chart bounds from nodes
const calculateChartBounds = (nodes) => {
    if (!nodes || nodes.length === 0) {
        return { minX: 0, minY: 0, maxX: 1200, maxY: 800, width: 1200, height: 800 };
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    nodes.forEach(node => {
        if (node.position) {
            const x = node.position.x;
            const y = node.position.y;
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

        // Calculate actual chart dimensions from nodes
        const bounds = calculateChartBounds(nodes);
        const padding = 50;

        // Create large canvas with actual dimensions
        const captureWidth = bounds.width + (padding * 2);
        const captureHeight = bounds.height + (padding * 2);

        // Handle Viewport Transform to ensure full capture
        const viewport = element.querySelector('.react-flow__viewport');
        let originalTransform = '';
        if (viewport) {
            originalTransform = viewport.style.transform;
            // Shift content to (padding, padding) and reset scale to 1
            viewport.style.transform = `translate(${-bounds.minX + padding}px, ${-bounds.minY + padding}px) scale(1)`;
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
                        !node.classList.contains('react-flow__background');
                }
                return true;
            },
            width: captureWidth,
            height: captureHeight,
            pixelRatio: 2,
            style: {
                transform: 'none', // Ensure container doesn't apply extra transforms
            }
        });

        // Restore Viewport
        if (viewport) {
            viewport.style.transform = originalTransform;
        }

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

        const bounds = calculateChartBounds(nodes);
        const padding = 50;
        const captureWidth = bounds.width + (padding * 2);
        const captureHeight = bounds.height + (padding * 2);

        // Handle Viewport
        const viewport = element.querySelector('.react-flow__viewport');
        let originalTransform = '';
        if (viewport) {
            originalTransform = viewport.style.transform;
            viewport.style.transform = `translate(${-bounds.minX + padding}px, ${-bounds.minY + padding}px) scale(1)`;
        }

        const dataUrl = await toPng(element, {
            cacheBust: true,
            backgroundColor: '#ffffff',
            filter: (node) => {
                if (node.classList) {
                    return !node.classList.contains('react-flow__controls') &&
                        !node.classList.contains('react-flow__minimap') &&
                        !node.classList.contains('react-flow__attribution') &&
                        !node.classList.contains('react-flow__background');
                }
                return true;
            },
            width: captureWidth,
            height: captureHeight,
            pixelRatio: 2
        });

        // Restore Viewport
        if (viewport) {
            viewport.style.transform = originalTransform;
        }

        if (instructionPanel) {
            instructionPanel.style.display = originalDisplay;
        }

        const pdf = new jsPDF({
            orientation: captureWidth > captureHeight ? 'landscape' : 'portrait',
            unit: 'px',
            format: [captureWidth, captureHeight]
        });

        pdf.addImage(dataUrl, 'PNG', 0, 0, captureWidth, captureHeight);
        pdf.save(fileName);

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

        const bounds = calculateChartBounds(nodes);
        const padding = 50;
        const captureWidth = bounds.width + (padding * 2);
        const captureHeight = bounds.height + (padding * 2);

        // Handle Viewport
        const viewport = element.querySelector('.react-flow__viewport');
        let originalTransform = '';
        if (viewport) {
            originalTransform = viewport.style.transform;
            viewport.style.transform = `translate(${-bounds.minX + padding}px, ${-bounds.minY + padding}px) scale(1)`;
        }

        const dataUrl = await toPng(element, {
            cacheBust: true,
            backgroundColor: '#ffffff',
            filter: (node) => {
                if (node.classList && (
                    node.classList.contains('react-flow__controls') ||
                    node.classList.contains('react-flow__minimap') ||
                    node.classList.contains('react-flow__attribution') ||
                    node.classList.contains('react-flow__background') ||
                    node.classList.contains('instruction-panel') ||
                    node.classList.contains('no-export')
                )) {
                    return false;
                }
                return true;
            },
            width: captureWidth,
            height: captureHeight,
            pixelRatio: 2
        });

        // Restore Viewport
        if (viewport) {
            viewport.style.transform = originalTransform;
        }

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
                            new TextRun({
                                text: "Organization Chart",
                                bold: true,
                                size: 32,
                            }),
                        ],
                        spacing: { after: 400 },
                    }),
                    new Paragraph({
                        children: [
                            new ImageRun({
                                data: Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0)),
                                transformation: {
                                    width: 600, // Fixed width for DOCX
                                    height: (captureHeight / captureWidth) * 600, // Maintain aspect ratio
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



export const exportToPPTX = async (elementId, nodes, edges, loadedCostPercentage = 125) => {
    try {
        if (!nodes || nodes.length === 0) {
            alert("No nodes to export!");
            return;
        }

        const pptx = new PptxGenJS();

        // Helper to sanitize text (remove control characters)
        const sanitizeText = (text) => {
            if (!text) return '';
            // Remove non-printable characters except newlines
            return text.toString().replace(/[\x00-\x09\x0B-\x1F\x7F]/g, '');
        };

        // Calculate bounds to set slide size
        const bounds = calculateChartBounds(nodes);
        const padding = 50; // pixels
        const widthPx = bounds.width + (padding * 2);
        const heightPx = bounds.height + (padding * 2);

        // Convert to inches (96 DPI approximation)
        let chartWidthIn = widthPx / 96;
        let chartHeightIn = heightPx / 96;

        // Standard PowerPoint Slide Size (16:9) is 10 x 5.625 inches
        const SLIDE_WIDTH = 10;
        const SLIDE_HEIGHT = 5.625;

        // Calculate Scale Factor to fit chart into slide
        // We use Math.min to ensure it fits within BOTH dimensions
        // We limit max scale to 1 (don't scale up small charts, just center them)
        const scaleX = SLIDE_WIDTH / chartWidthIn;
        const scaleY = SLIDE_HEIGHT / chartHeightIn;
        const scaleFactor = Math.min(scaleX, scaleY, 1);

        // Use default layout (LAYOUT_16x9) - No custom layout definition
        // pptx.layout = 'LAYOUT_16x9'; // This is default

        const slide = pptx.addSlide();

        // Offset to center/place chart in slide (accounting for minX/minY)
        const offsetX = padding - bounds.minX;
        const offsetY = padding - bounds.minY;

        // Helper to convert px to inches with SCALING
        const pxToIn = (px) => parseFloat(((px / 96) * scaleFactor).toFixed(2));

        // Helper for raw inches scaling (for cost panel)
        const scaleIn = (val) => parseFloat((val * scaleFactor).toFixed(2));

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
                fontSize: Math.max(8, Math.round(10 * scaleFactor)),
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
                    const sX = sourceNode.position.x + offsetX;
                    const sY = sourceNode.position.y + offsetY;
                    const sW = sourceNode.width || 280;
                    const sH = sourceNode.height || 200; // Increased Height for connectors too

                    const tX = targetNode.position.x + offsetX;
                    const tY = targetNode.position.y + offsetY;
                    const tW = targetNode.width || 280;

                    // Calculate start and end points (Bottom Center -> Top Center)
                    // Use precise center points
                    const startX = sX + (sW / 2);
                    const startY = sY + sH;
                    const endX = tX + (tW / 2);
                    const endY = tY;

                    // Simple Elbow Logic: Vertical -> Horizontal -> Vertical
                    const midY = startY + (endY - startY) / 2;

                    // Draw the line using separate line shapes for editability
                    const lineColor = '94a3b8'; // Slate-400
                    const lineWidth = 1.5 * scaleFactor;

                    // Helper to ensure straight lines by rounding to 2 decimal places
                    const p = (val) => parseFloat(pxToIn(val).toFixed(2));

                    // Segment 1: Vertical down from Source
                    slide.addShape('line', {
                        x: p(startX), y: p(startY),
                        w: 0, h: p(midY - startY), // Width 0 for vertical line
                        line: { color: lineColor, width: lineWidth }
                    });

                    // Segment 2: Horizontal across
                    slide.addShape('line', {
                        x: p(Math.min(startX, endX)), y: p(midY),
                        w: p(Math.abs(endX - startX)), h: 0, // Height 0 for horizontal line
                        line: { color: lineColor, width: lineWidth }
                    });

                    // Segment 3: Vertical down to Target
                    slide.addShape('line', {
                        x: p(endX), y: p(midY),
                        w: 0, h: p(endY - midY), // Width 0 for vertical line
                        line: { color: lineColor, width: lineWidth }
                    });
                }
            });
        }

        // 2. Draw Nodes
        nodes.forEach(node => {
            const x = pxToIn(node.position.x + offsetX);
            const y = pxToIn(node.position.y + offsetY);
            const w = Math.max(0.01, pxToIn(node.width || 280));
            // Increase default height to accommodate spacing
            const h = Math.max(0.01, pxToIn(node.height || 200));

            // Determine styling based on data
            const isVacant = !node.data.name || node.data.name.toLowerCase() === 'vacant';
            const isRedundant = node.data.redundant && (node.data.redundant.toString().toUpperCase() === 'Y');

            // Default Styles (Matching CustomNode.jsx & index.css)
            let fillColor = 'f0f2f5';
            if (!isVacant) fillColor = 'FFFFFF';

            let borderColor = '333333';
            let borderType = 'solid';
            let borderWidth = 2 * scaleFactor;

            let avatarBg = '2563eb';
            let avatarText = 'FFFFFF';

            if (isVacant) {
                fillColor = 'f0f2f5';
                borderColor = '666666';
                borderType = 'dash';
                borderWidth = 2 * scaleFactor;
                avatarBg = 'e2e8f0';
            } else if (isRedundant) {
                borderColor = 'FF0000';
                borderWidth = 3 * scaleFactor;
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
                line: { color: 'FFFFFF', width: 2 * scaleFactor },
                rectRadius: 1 // Fully rounded
            });

            // Initials inside Avatar
            const initials = isVacant ? '?' : getInitials(node.data.name);
            const avatarFontSize = Math.max(8, Math.round(12 * scaleFactor));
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
            const nameY = pxToIn(35);
            const desigY = pxToIn(65); // 70 -> 65 (give more room for wrapping)
            const bandY = pxToIn(105); // 100 -> 105 (Push down further)
            const salaryLineY = pxToIn(150); // 135 -> 150
            const salaryY = pxToIn(155); // 140 -> 155

            // Name
            const nameFontSize = Math.max(10, Math.round(16 * scaleFactor));
            slide.addText(sanitizeText(node.data.name) || 'Vacant', {
                x: x, y: y + nameY, w: w, h: scaleIn(0.25),
                fontSize: nameFontSize,
                bold: true,
                align: 'center',
                valign: 'top',
                color: '1e293b'
            });

            // Designation - Enable wrapping
            const desigFontSize = Math.max(8, Math.round(12 * scaleFactor));
            slide.addText(sanitizeText(node.data.designation) || '', {
                x: x, y: y + desigY, w: w, h: scaleIn(0.4), // Increased height for wrapping
                fontSize: desigFontSize,
                color: '64748b',
                align: 'center',
                valign: 'top',
                wrap: true // Allow wrapping
            });

            // Band (if exists)
            if (node.data.band) {
                const bandFontSize = Math.max(8, Math.round(11 * scaleFactor));
                slide.addText(`Band: ${sanitizeText(node.data.band)}`, {
                    x: x, y: y + bandY, w: w, h: scaleIn(0.2),
                    fontSize: bandFontSize,
                    color: '64748b',
                    align: 'center',
                    valign: 'top',
                    wrap: true // Allow wrapping
                });
            }

            // Salary (if shown)
            if (node.data.showSalary && node.data.salary) {
                // Separator line
                slide.addShape('line', {
                    x: x + pxToIn(20), y: y + salaryLineY, w: Math.max(0.01, w - pxToIn(40)), h: 0,
                    line: { color: 'e2e8f0', width: 1 }
                });

                const salaryFontSize = Math.max(8, Math.round(12 * scaleFactor));
                slide.addText(sanitizeText(node.data.salary), {
                    x: x, y: y + salaryY, w: w, h: scaleIn(0.2),
                    fontSize: salaryFontSize,
                    color: '2563eb',
                    bold: true,
                    align: 'center',
                    valign: 'top'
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



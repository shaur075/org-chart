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
        const padding = 100; // Reasonable padding

        // Create large canvas with actual dimensions
        const captureWidth = bounds.width + (padding * 2);
        const captureHeight = bounds.height + (padding * 2);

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
            pixelRatio: 3,  // High quality
            skipFonts: false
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

        // Calculate actual chart dimensions
        const bounds = calculateChartBounds(nodes);
        const padding = 100;
        const captureWidth = bounds.width + (padding * 2);
        const captureHeight = bounds.height + (padding * 2);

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
            pixelRatio: 3,
            skipFonts: false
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

        // --- Draw Cost Panel (Top Left) ---
        if (showCostPanel) {
            const panelX = 0.2; // inches (fixed margin)
            const panelY = 0.2; // inches
            // Scale the panel size too
            const panelW = scaleIn(costs.hasRedundancy ? 4.5 : 3.0);
            const panelH = scaleIn(1.5);
            const fontSizeHeader = Math.max(8, Math.round(12 * scaleFactor));
            const fontSizeBody = Math.max(6, Math.round(10 * scaleFactor));

            // Panel Background
            slide.addShape('rect', {
                x: panelX, y: panelY, w: panelW, h: panelH,
                fill: { color: 'FFFFFF' },
                line: { color: 'e2e8f0', width: 1 }
            });

            // Header
            slide.addText(sanitizeText("Cost Analysis (Total Organization)"), {
                x: panelX + scaleIn(0.1), y: panelY + scaleIn(0.1), w: panelW - scaleIn(0.2), h: scaleIn(0.2),
                fontSize: fontSizeHeader, color: '64748b', bold: false
            });

            // Columns
            const col1X = panelX + scaleIn(0.1);
            const colWidth = (panelW - scaleIn(0.2)) / (costs.hasRedundancy ? 2 : 1);

            // As-Is Column
            let currentY = panelY + scaleIn(0.4);
            if (costs.hasRedundancy) {
                slide.addText(sanitizeText("As-Is"), { x: col1X, y: currentY, w: colWidth, h: scaleIn(0.2), fontSize: fontSizeBody, bold: true, underline: true });
                currentY += scaleIn(0.2);
            }

            slide.addText(sanitizeText(`Monthly: ${formatCurrency(costs.asIs.monthly)}`), { x: col1X, y: currentY, w: colWidth, h: scaleIn(0.2), fontSize: fontSizeBody, color: '1e293b' });
            currentY += scaleIn(0.2);
            slide.addText(sanitizeText(`Annual: ${formatCurrency(costs.asIs.annual)}`), { x: col1X, y: currentY, w: colWidth, h: scaleIn(0.2), fontSize: fontSizeBody, color: '16a34a', bold: true }); // Green
            currentY += scaleIn(0.2);
            slide.addText(sanitizeText(`Fully Loaded: ${formatCurrency(costs.asIs.fullyLoaded)}`), { x: col1X, y: currentY, w: colWidth, h: scaleIn(0.2), fontSize: fontSizeBody, color: '2563eb', bold: true }); // Blue

            // Optimized Column
            if (costs.hasRedundancy) {
                const col2X = col1X + colWidth;
                currentY = panelY + scaleIn(0.4);
                slide.addText(sanitizeText("Excl. Redundant"), { x: col2X, y: currentY, w: colWidth, h: scaleIn(0.2), fontSize: fontSizeBody, bold: true, underline: true, color: '16a34a' });
                currentY += scaleIn(0.2);

                slide.addText(sanitizeText(`Monthly: ${formatCurrency(costs.optimized.monthly)}`), { x: col2X, y: currentY, w: colWidth, h: scaleIn(0.2), fontSize: fontSizeBody, color: '1e293b' });
                currentY += scaleIn(0.2);
                slide.addText(sanitizeText(`Annual: ${formatCurrency(costs.optimized.annual)}`), { x: col2X, y: currentY, w: colWidth, h: scaleIn(0.2), fontSize: fontSizeBody, color: '16a34a', bold: true });
                currentY += scaleIn(0.2);
                slide.addText(sanitizeText(`Fully Loaded: ${formatCurrency(costs.optimized.fullyLoaded)}`), { x: col2X, y: currentY, w: colWidth, h: scaleIn(0.2), fontSize: fontSizeBody, color: '2563eb', bold: true });
            }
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
                    const sH = sourceNode.height || 160;

                    const tX = targetNode.position.x + offsetX;
                    const tY = targetNode.position.y + offsetY;
                    const tW = targetNode.width || 280;

                    // Calculate start and end points (Bottom Center -> Top Center)
                    const startX = sX + (sW / 2);
                    const startY = sY + sH;
                    const endX = tX + (tW / 2);
                    const endY = tY;

                    // Simple Elbow Logic
                    const midY = startY + (endY - startY) / 2;

                    // Draw the line using separate line shapes for editability
                    const lineColor = '94a3b8'; // Slate-400
                    const lineWidth = 1.5 * scaleFactor; // Scale line width too

                    // Ensure dimensions are never 0 to avoid PPTX issues
                    // Segment 1: Vertical down
                    slide.addShape('line', {
                        x: pxToIn(startX), y: pxToIn(Math.min(startY, midY)),
                        w: 0.01, h: Math.max(0.01, pxToIn(Math.abs(midY - startY))),
                        line: { color: lineColor, width: lineWidth }
                    });

                    // Segment 2: Horizontal
                    slide.addShape('line', {
                        x: pxToIn(Math.min(startX, endX)), y: pxToIn(midY),
                        w: Math.max(0.01, pxToIn(Math.abs(endX - startX))), h: 0.01,
                        line: { color: lineColor, width: lineWidth }
                    });

                    // Segment 3: Vertical down to target
                    slide.addShape('line', {
                        x: pxToIn(endX), y: pxToIn(Math.min(midY, endY)),
                        w: 0.01, h: Math.max(0.01, pxToIn(Math.abs(endY - midY))),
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
            const h = Math.max(0.01, pxToIn(node.height || 160));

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
                line: { color: borderColor, width: borderWidth, dashType: borderType }
            });

            // Avatar Circle (Top Left)
            // Position: -25px top, 15px left relative to node
            const avatarSizePx = 50;
            const avatarSizeIn = pxToIn(avatarSizePx);
            const avatarX = x + pxToIn(15);
            const avatarY = y - pxToIn(25);

            slide.addShape('oval', {
                x: avatarX, y: avatarY, w: Math.max(0.01, avatarSizeIn), h: Math.max(0.01, avatarSizeIn),
                fill: { color: avatarBg },
                line: { color: 'FFFFFF', width: 2 * scaleFactor }
            });

            // Initials inside Avatar
            const initials = isVacant ? '?' : getInitials(node.data.name);
            const avatarFontSize = Math.max(8, Math.round(14 * scaleFactor));
            slide.addText(sanitizeText(initials), {
                x: avatarX, y: avatarY, w: avatarSizeIn, h: avatarSizeIn,
                fontSize: avatarFontSize,
                bold: true,
                align: 'center',
                valign: 'middle',
                color: isVacant ? '64748b' : avatarText
            });

            // Name
            const nameFontSize = Math.max(10, Math.round(18 * scaleFactor));
            slide.addText(sanitizeText(node.data.name) || 'Vacant', {
                x: x, y: y + pxToIn(35), w: w, h: scaleIn(0.3),
                fontSize: nameFontSize,
                bold: true,
                align: 'center',
                color: '1e293b'
            });

            // Designation
            const desigFontSize = Math.max(8, Math.round(14 * scaleFactor));
            slide.addText(sanitizeText(node.data.designation) || '', {
                x: x, y: y + pxToIn(65), w: w, h: scaleIn(0.25),
                fontSize: desigFontSize,
                color: '64748b',
                align: 'center'
            });

            // Band (if exists)
            if (node.data.band) {
                const bandFontSize = Math.max(8, Math.round(12 * scaleFactor));
                slide.addText(`Band: ${sanitizeText(node.data.band)}`, {
                    x: x, y: y + pxToIn(90), w: w, h: scaleIn(0.2),
                    fontSize: bandFontSize,
                    color: '64748b',
                    align: 'center'
                });
            }

            // Salary (if shown)
            if (node.data.showSalary && node.data.salary) {
                // Separator line
                slide.addShape('line', {
                    x: x + pxToIn(20), y: y + pxToIn(120), w: Math.max(0.01, w - pxToIn(40)), h: 0.01,
                    line: { color: 'e2e8f0', width: 1 }
                });

                const salaryFontSize = Math.max(8, Math.round(14 * scaleFactor));
                slide.addText(sanitizeText(node.data.salary), {
                    x: x, y: y + pxToIn(125), w: w, h: scaleIn(0.2),
                    fontSize: salaryFontSize,
                    color: '2563eb',
                    bold: true,
                    align: 'center'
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

export const exportTestPPTX = async () => {
    try {
        const pptx = new PptxGenJS();
        const slide = pptx.addSlide();
        slide.addText("Hello World - Test Export", { x: 1, y: 1, w: 8, h: 1, fontSize: 24, color: '363636' });
        await pptx.writeFile({ fileName: 'Test_Export.pptx' });
    } catch (error) {
        console.error("Error exporting Test PPTX:", error);
        alert("Failed to export Test PPTX. Error: " + error.message);
    }
};

// DEBUG 1: Geometry Only (Nodes + Lines + Avatars, No Text)
export const exportDebugBasic = async (elementId, nodes, edges) => {
    try {
        const pptx = new PptxGenJS();
        const bounds = calculateChartBounds(nodes);
        const padding = 50;
        const widthPx = bounds.width + (padding * 2);
        const heightPx = bounds.height + (padding * 2);
        let chartWidthIn = widthPx / 96;
        let chartHeightIn = heightPx / 96;
        const SLIDE_WIDTH = 10;
        const SLIDE_HEIGHT = 5.625;
        const scaleX = SLIDE_WIDTH / chartWidthIn;
        const scaleY = SLIDE_HEIGHT / chartHeightIn;
        const scaleFactor = Math.min(scaleX, scaleY, 1);
        const slide = pptx.addSlide();
        const offsetX = padding - bounds.minX;
        const offsetY = padding - bounds.minY;
        const pxToIn = (px) => parseFloat(((px / 96) * scaleFactor).toFixed(2));

        if (edges) {
            edges.forEach(edge => {
                const sourceNode = nodes.find(n => n.id === edge.source);
                const targetNode = nodes.find(n => n.id === edge.target);
                if (sourceNode && targetNode) {
                    const sX = sourceNode.position.x + offsetX;
                    const sY = sourceNode.position.y + offsetY;
                    const sW = sourceNode.width || 280;
                    const sH = sourceNode.height || 160;
                    const tX = targetNode.position.x + offsetX;
                    const tY = targetNode.position.y + offsetY;
                    const tW = targetNode.width || 280;
                    const startX = sX + (sW / 2);
                    const startY = sY + sH;
                    const endX = tX + (tW / 2);
                    const endY = tY;
                    const midY = startY + (endY - startY) / 2;
                    const lineWidth = 1.5 * scaleFactor;

                    slide.addShape('line', { x: pxToIn(startX), y: pxToIn(Math.min(startY, midY)), w: 0.01, h: Math.max(0.01, pxToIn(Math.abs(midY - startY))), line: { color: '94a3b8', width: lineWidth } });
                    slide.addShape('line', { x: pxToIn(Math.min(startX, endX)), y: pxToIn(midY), w: Math.max(0.01, pxToIn(Math.abs(endX - startX))), h: 0.01, line: { color: '94a3b8', width: lineWidth } });
                    slide.addShape('line', { x: pxToIn(endX), y: pxToIn(Math.min(midY, endY)), w: 0.01, h: Math.max(0.01, pxToIn(Math.abs(endY - midY))), line: { color: '94a3b8', width: lineWidth } });
                }
            });
        }

        nodes.forEach(node => {
            const x = pxToIn(node.position.x + offsetX);
            const y = pxToIn(node.position.y + offsetY);
            const w = Math.max(0.01, pxToIn(node.width || 280));
            const h = Math.max(0.01, pxToIn(node.height || 160));

            // Main Box
            slide.addShape('rect', { x: x, y: y, w: w, h: h, fill: { color: 'f0f2f5' }, line: { color: '333333', width: 1 } });

            // Avatar Circle (Geometry Only)
            const avatarSizePx = 50;
            const avatarSizeIn = pxToIn(avatarSizePx);
            const avatarX = x + pxToIn(15);
            const avatarY = y - pxToIn(25);
            slide.addShape('oval', {
                x: avatarX, y: avatarY, w: Math.max(0.01, avatarSizeIn), h: Math.max(0.01, avatarSizeIn),
                fill: { color: '2563eb' },
                line: { color: 'FFFFFF', width: 2 * scaleFactor }
            });
        });

        await pptx.writeFile({ fileName: 'Debug_Basic_Geometry.pptx' });
    } catch (error) {
        alert("Debug Basic Failed: " + error.message);
    }
};

// DEBUG 2: Text Only (Nodes + All Text, No Lines, No Avatars)
export const exportDebugText = async (elementId, nodes) => {
    try {
        const pptx = new PptxGenJS();
        const bounds = calculateChartBounds(nodes);
        const padding = 50;
        const widthPx = bounds.width + (padding * 2);
        const heightPx = bounds.height + (padding * 2);
        let chartWidthIn = widthPx / 96;
        let chartHeightIn = heightPx / 96;
        const SLIDE_WIDTH = 10;
        const SLIDE_HEIGHT = 5.625;
        const scaleX = SLIDE_WIDTH / chartWidthIn;
        const scaleY = SLIDE_HEIGHT / chartHeightIn;
        const scaleFactor = Math.min(scaleX, scaleY, 1);
        const slide = pptx.addSlide();
        const offsetX = padding - bounds.minX;
        const offsetY = padding - bounds.minY;
        const pxToIn = (px) => parseFloat(((px / 96) * scaleFactor).toFixed(2));
        const scaleIn = (val) => parseFloat((val * scaleFactor).toFixed(2));

        const sanitizeText = (text) => {
            if (!text) return '';
            return text.toString().replace(/[\x00-\x09\x0B-\x1F\x7F]/g, '');
        };

        nodes.forEach(node => {
            const x = pxToIn(node.position.x + offsetX);
            const y = pxToIn(node.position.y + offsetY);
            const w = Math.max(0.01, pxToIn(node.width || 280));
            const h = Math.max(0.01, pxToIn(node.height || 160));

            slide.addShape('rect', { x: x, y: y, w: w, h: h, fill: { color: 'FFFFFF' }, line: { color: '333333', width: 1 } });

            const nameFontSize = Math.max(10, Math.round(18 * scaleFactor));
            slide.addText(sanitizeText(node.data.name) || 'Vacant', {
                x: x, y: y + pxToIn(35), w: w, h: scaleIn(0.3),
                fontSize: nameFontSize, bold: true, align: 'center', color: '1e293b'
            });

            const desigFontSize = Math.max(8, Math.round(14 * scaleFactor));
            slide.addText(sanitizeText(node.data.designation) || '', {
                x: x, y: y + pxToIn(65), w: w, h: scaleIn(0.25),
                fontSize: desigFontSize, color: '64748b', align: 'center'
            });

            if (node.data.showSalary && node.data.salary) {
                const salaryFontSize = Math.max(8, Math.round(14 * scaleFactor));
                slide.addText(sanitizeText(node.data.salary), {
                    x: x, y: y + pxToIn(125), w: w, h: scaleIn(0.2),
                    fontSize: salaryFontSize, color: '2563eb', bold: true, align: 'center'
                });
            }
        });

        await pptx.writeFile({ fileName: 'Debug_Text_Only.pptx' });
    } catch (error) {
        alert("Debug Text Failed: " + error.message);
    }
};

// DEBUG 3: Full Export WITHOUT Cost Panel
export const exportDebugNoCost = async (elementId, nodes, edges) => {
    // Re-use the main export logic but force loadedCostPercentage to a value that might trigger hidden panel if we had logic,
    // but actually we need to copy the main function or modify it.
    // Simplest is to call the main function with a flag, but since we can't easily change signature without breaking things,
    // let's just copy the logic for this debug function. It's safer.

    // Actually, we can just call exportToPPTX with a special flag if we modify it,
    // but let's keep it separate to avoid breaking the main path.
    // For brevity, I will call exportToPPTX but pass a modified nodes array?
    // No, cost panel logic is inside.
    // Let's just implement a stripped down version.

    // ... (Copy of exportToPPTX logic but with showCostPanel forced to false)
    // To save tokens/space, I will implement it by calling exportToPPTX with a modified nodes array?
    // No, cost panel logic is inside.
    // Let's just implement a stripped down version.

    try {
        const pptx = new PptxGenJS();
        const bounds = calculateChartBounds(nodes);
        const padding = 50;
        const widthPx = bounds.width + (padding * 2);
        const heightPx = bounds.height + (padding * 2);
        let chartWidthIn = widthPx / 96;
        let chartHeightIn = heightPx / 96;
        const SLIDE_WIDTH = 10;
        const SLIDE_HEIGHT = 5.625;
        const scaleX = SLIDE_WIDTH / chartWidthIn;
        const scaleY = SLIDE_HEIGHT / chartHeightIn;
        const scaleFactor = Math.min(scaleX, scaleY, 1);
        const slide = pptx.addSlide();
        const offsetX = padding - bounds.minX;
        const offsetY = padding - bounds.minY;
        const pxToIn = (px) => parseFloat(((px / 96) * scaleFactor).toFixed(2));
        const scaleIn = (val) => parseFloat((val * scaleFactor).toFixed(2));
        const sanitizeText = (text) => text ? text.toString().replace(/[\x00-\x09\x0B-\x1F\x7F]/g, '') : '';
        const getInitials = (fullName) => {
            if (!fullName) return '?';
            const parts = fullName.split(' ').filter(p => p.length > 0);
            if (parts.length === 0) return '?';
            if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
            return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
        };

        // SKIP COST PANEL LOGIC

        // Draw Edges
        if (edges) {
            edges.forEach(edge => {
                const sourceNode = nodes.find(n => n.id === edge.source);
                const targetNode = nodes.find(n => n.id === edge.target);
                if (sourceNode && targetNode) {
                    const sX = sourceNode.position.x + offsetX;
                    const sY = sourceNode.position.y + offsetY;
                    const sW = sourceNode.width || 280;
                    const sH = sourceNode.height || 160;
                    const tX = targetNode.position.x + offsetX;
                    const tY = targetNode.position.y + offsetY;
                    const tW = targetNode.width || 280;
                    const startX = sX + (sW / 2);
                    const startY = sY + sH;
                    const endX = tX + (tW / 2);
                    const endY = tY;
                    const midY = startY + (endY - startY) / 2;
                    const lineWidth = 1.5 * scaleFactor;

                    slide.addShape('line', { x: pxToIn(startX), y: pxToIn(Math.min(startY, midY)), w: 0.01, h: Math.max(0.01, pxToIn(Math.abs(midY - startY))), line: { color: '94a3b8', width: lineWidth } });
                    slide.addShape('line', { x: pxToIn(Math.min(startX, endX)), y: pxToIn(midY), w: Math.max(0.01, pxToIn(Math.abs(endX - startX))), h: 0.01, line: { color: '94a3b8', width: lineWidth } });
                    slide.addShape('line', { x: pxToIn(endX), y: pxToIn(Math.min(midY, endY)), w: 0.01, h: Math.max(0.01, pxToIn(Math.abs(endY - midY))), line: { color: '94a3b8', width: lineWidth } });
                }
            });
        }

        // Draw Nodes
        nodes.forEach(node => {
            const x = pxToIn(node.position.x + offsetX);
            const y = pxToIn(node.position.y + offsetY);
            const w = Math.max(0.01, pxToIn(node.width || 280));
            const h = Math.max(0.01, pxToIn(node.height || 160));
            const isVacant = !node.data.name || node.data.name.toLowerCase() === 'vacant';
            const isRedundant = node.data.redundant && (node.data.redundant.toString().toUpperCase() === 'Y');
            let fillColor = isVacant ? 'f0f2f5' : 'FFFFFF';
            let borderColor = isVacant ? '666666' : (isRedundant ? 'FF0000' : '333333');
            let borderType = isVacant ? 'dash' : 'solid';
            let borderWidth = (isRedundant ? 3 : 2) * scaleFactor;
            let avatarBg = isVacant ? 'e2e8f0' : '2563eb';
            let avatarText = 'FFFFFF';

            slide.addShape('rect', { x: x, y: y, w: w, h: h, fill: { color: fillColor }, line: { color: borderColor, width: borderWidth, dashType: borderType } });

            const avatarSizePx = 50;
            const avatarSizeIn = pxToIn(avatarSizePx);
            const avatarX = x + pxToIn(15);
            const avatarY = y - pxToIn(25);
            slide.addShape('oval', { x: avatarX, y: avatarY, w: Math.max(0.01, avatarSizeIn), h: Math.max(0.01, avatarSizeIn), fill: { color: avatarBg }, line: { color: 'FFFFFF', width: 2 * scaleFactor } });

            const initials = isVacant ? '?' : getInitials(node.data.name);
            const avatarFontSize = Math.max(8, Math.round(14 * scaleFactor));
            slide.addText(sanitizeText(initials), { x: avatarX, y: avatarY, w: avatarSizeIn, h: avatarSizeIn, fontSize: avatarFontSize, bold: true, align: 'center', valign: 'middle', color: isVacant ? '64748b' : avatarText });

            const nameFontSize = Math.max(10, Math.round(18 * scaleFactor));
            slide.addText(sanitizeText(node.data.name) || 'Vacant', { x: x, y: y + pxToIn(35), w: w, h: scaleIn(0.3), fontSize: nameFontSize, bold: true, align: 'center', color: '1e293b' });

            const desigFontSize = Math.max(8, Math.round(14 * scaleFactor));
            slide.addText(sanitizeText(node.data.designation) || '', { x: x, y: y + pxToIn(65), w: w, h: scaleIn(0.25), fontSize: desigFontSize, color: '64748b', align: 'center' });

            if (node.data.band) {
                const bandFontSize = Math.max(8, Math.round(12 * scaleFactor));
                slide.addText(`Band: ${sanitizeText(node.data.band)}`, { x: x, y: y + pxToIn(90), w: w, h: scaleIn(0.2), fontSize: bandFontSize, color: '64748b', align: 'center' });
            }

            if (node.data.showSalary && node.data.salary) {
                slide.addShape('line', { x: x + pxToIn(20), y: y + pxToIn(120), w: Math.max(0.01, w - pxToIn(40)), h: 0.01, line: { color: 'e2e8f0', width: 1 } });
                const salaryFontSize = Math.max(8, Math.round(14 * scaleFactor));
                slide.addText(sanitizeText(node.data.salary), { x: x, y: y + pxToIn(125), w: w, h: scaleIn(0.2), fontSize: salaryFontSize, color: '2563eb', bold: true, align: 'center' });
            }
        });

        await pptx.writeFile({ fileName: 'Debug_No_Cost_Panel.pptx' });
    } catch (error) {
        alert("Debug No Cost Failed: " + error.message);
    }
};

// DEBUG 4: Full Export WITHOUT Avatars (Ovals)
export const exportDebugNoAvatars = async (elementId, nodes, edges, loadedCostPercentage = 125) => {
    try {
        // ... Copy of exportToPPTX but skipping 'oval' shapes ...
        // For efficiency, I'll just copy the necessary parts and skip the oval call.
        const pptx = new PptxGenJS();
        const bounds = calculateChartBounds(nodes);
        const padding = 50;
        const widthPx = bounds.width + (padding * 2);
        const heightPx = bounds.height + (padding * 2);
        let chartWidthIn = widthPx / 96;
        let chartHeightIn = heightPx / 96;
        const SLIDE_WIDTH = 10;
        const SLIDE_HEIGHT = 5.625;
        const scaleX = SLIDE_WIDTH / chartWidthIn;
        const scaleY = SLIDE_HEIGHT / chartHeightIn;
        const scaleFactor = Math.min(scaleX, scaleY, 1);
        const slide = pptx.addSlide();
        const offsetX = padding - bounds.minX;
        const offsetY = padding - bounds.minY;
        const pxToIn = (px) => parseFloat(((px / 96) * scaleFactor).toFixed(2));
        const scaleIn = (val) => parseFloat((val * scaleFactor).toFixed(2));
        const sanitizeText = (text) => text ? text.toString().replace(/[\x00-\x09\x0B-\x1F\x7F]/g, '') : '';
        const getInitials = (fullName) => {
            if (!fullName) return '?';
            const parts = fullName.split(' ').filter(p => p.length > 0);
            if (parts.length === 0) return '?';
            if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
            return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
        };

        // Cost Panel (if loadedCostPercentage is provided and > 0)
        if (loadedCostPercentage > 0) {
            const costPanelHeight = scaleIn(0.5);
            const costPanelY = pxToIn(offsetY - 50); // Position above the chart
            const costPanelX = pxToIn(offsetX);
            const costPanelWidth = pxToIn(bounds.width);

            slide.addShape('rect', {
                x: costPanelX, y: costPanelY, w: costPanelWidth, h: costPanelHeight,
                fill: { color: 'e0f2f7' }, // Light blue background
                line: { color: 'a7d9ed', width: 1 }
            });

            const costFontSize = Math.max(8, Math.round(14 * scaleFactor));
            slide.addText(`Total Annual Cost: $${loadedCostPercentage.toLocaleString()}`, {
                x: costPanelX, y: costPanelY + scaleIn(0.1), w: costPanelWidth, h: costPanelHeight - scaleIn(0.2),
                fontSize: costFontSize,
                color: '007bff', // Blue text
                align: 'center',
                valign: 'middle',
                bold: true
            });
        }

        // Draw Edges
        if (edges) {
            edges.forEach(edge => {
                const sourceNode = nodes.find(n => n.id === edge.source);
                const targetNode = nodes.find(n => n.id === edge.target);
                if (sourceNode && targetNode) {
                    const sX = sourceNode.position.x + offsetX;
                    const sY = sourceNode.position.y + offsetY;
                    const sW = sourceNode.width || 280;
                    const sH = sourceNode.height || 160;
                    const tX = targetNode.position.x + offsetX;
                    const tY = targetNode.position.y + offsetY;
                    const tW = targetNode.width || 280;
                    const startX = sX + (sW / 2);
                    const startY = sY + sH;
                    const endX = tX + (tW / 2);
                    const endY = tY;
                    const midY = startY + (endY - startY) / 2;
                    const lineWidth = 1.5 * scaleFactor;

                    slide.addShape('line', { x: pxToIn(startX), y: pxToIn(Math.min(startY, midY)), w: 0.01, h: Math.max(0.01, pxToIn(Math.abs(midY - startY))), line: { color: '94a3b8', width: lineWidth } });
                    slide.addShape('line', { x: pxToIn(Math.min(startX, endX)), y: pxToIn(midY), w: Math.max(0.01, pxToIn(Math.abs(endX - startX))), h: 0.01, line: { color: '94a3b8', width: lineWidth } });
                    slide.addShape('line', { x: pxToIn(endX), y: pxToIn(Math.min(midY, endY)), w: 0.01, h: Math.max(0.01, pxToIn(Math.abs(endY - midY))), line: { color: '94a3b8', width: lineWidth } });
                }
            });
        }

        // Draw Nodes
        nodes.forEach(node => {
            const x = pxToIn(node.position.x + offsetX);
            const y = pxToIn(node.position.y + offsetY);
            const w = Math.max(0.01, pxToIn(node.width || 280));
            const h = Math.max(0.01, pxToIn(node.height || 160));
            const isVacant = !node.data.name || node.data.name.toLowerCase() === 'vacant';
            const isRedundant = node.data.redundant && (node.data.redundant.toString().toUpperCase() === 'Y');
            let fillColor = isVacant ? 'f0f2f5' : 'FFFFFF';
            let borderColor = isVacant ? '666666' : (isRedundant ? 'FF0000' : '333333');
            let borderType = isVacant ? 'dash' : 'solid';
            let borderWidth = (isRedundant ? 3 : 2) * scaleFactor;
            let avatarBg = isVacant ? 'e2e8f0' : '2563eb';
            let avatarText = 'FFFFFF';

            slide.addShape('rect', { x: x, y: y, w: w, h: h, fill: { color: fillColor }, line: { color: borderColor, width: borderWidth, dashType: borderType } });

            const avatarSizePx = 50;
            const avatarSizeIn = pxToIn(avatarSizePx);
            const avatarX = x + pxToIn(15);
            const avatarY = y - pxToIn(25);

            // SKIP OVAL SHAPE
            // slide.addShape('oval', { x: avatarX, y: avatarY, w: Math.max(0.01, avatarSizeIn), h: Math.max(0.01, avatarSizeIn), fill: { color: avatarBg }, line: { color: 'FFFFFF', width: 2 * scaleFactor } });

            const initials = isVacant ? '?' : getInitials(node.data.name);
            const avatarFontSize = Math.max(8, Math.round(14 * scaleFactor));
            slide.addText(sanitizeText(initials), { x: avatarX, y: avatarY, w: avatarSizeIn, h: avatarSizeIn, fontSize: avatarFontSize, bold: true, align: 'center', valign: 'middle', color: isVacant ? '64748b' : avatarText });

            const nameFontSize = Math.max(10, Math.round(18 * scaleFactor));
            slide.addText(sanitizeText(node.data.name) || 'Vacant', { x: x, y: y + pxToIn(35), w: w, h: scaleIn(0.3), fontSize: nameFontSize, bold: true, align: 'center', color: '1e293b' });

            const desigFontSize = Math.max(8, Math.round(14 * scaleFactor));
            slide.addText(sanitizeText(node.data.designation) || '', { x: x, y: y + pxToIn(65), w: w, h: scaleIn(0.25), fontSize: desigFontSize, color: '64748b', align: 'center' });

            if (node.data.band) {
                const bandFontSize = Math.max(8, Math.round(12 * scaleFactor));
                slide.addText(`Band: ${sanitizeText(node.data.band)}`, { x: x, y: y + pxToIn(90), w: w, h: scaleIn(0.2), fontSize: bandFontSize, color: '64748b', align: 'center' });
            }

            if (node.data.showSalary && node.data.salary) {
                slide.addShape('line', { x: x + pxToIn(20), y: y + pxToIn(120), w: Math.max(0.01, w - pxToIn(40)), h: 0.01, line: { color: 'e2e8f0', width: 1 } });
                const salaryFontSize = Math.max(8, Math.round(14 * scaleFactor));
                slide.addText(sanitizeText(node.data.salary), { x: x, y: y + pxToIn(125), w: w, h: scaleIn(0.2), fontSize: salaryFontSize, color: '2563eb', bold: true, align: 'center' });
            }
        });

        await pptx.writeFile({ fileName: 'Debug_No_Avatars.pptx' });
    } catch (error) {
        alert("Debug No Avatars Failed: " + error.message);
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

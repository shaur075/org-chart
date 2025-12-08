import React from 'react';
import { Download, FileText, Monitor, Image, FileType } from 'lucide-react';
import { exportToPDF, exportToPNG, exportToPPTX, exportToDOCX } from '../utils/exportUtils';

const ExportControls = ({ elementId, nodes, edges, loadedCostPercentage, layoutDirection }) => {
    return (
        <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Export Options</h3>
            <div className="grid grid-cols-2 gap-2">
                <button
                    onClick={() => exportToPNG(elementId, nodes)}
                    className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
                >
                    <Image className="w-4 h-4" />
                    PNG
                </button>
                <button
                    onClick={() => exportToPDF(elementId, nodes)}
                    className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
                >
                    <FileText className="w-4 h-4" />
                    PDF
                </button>
                <button
                    onClick={() => exportToPPTX(elementId, nodes, edges, loadedCostPercentage, layoutDirection)}
                    className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
                >
                    <Monitor className="w-4 h-4" />
                    PPTX
                </button>
                <button
                    onClick={() => exportToDOCX(elementId, nodes, edges, loadedCostPercentage)}
                    className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
                >
                    <FileType className="w-4 h-4" />
                    DOCX
                </button>
            </div>
        </div>
    );
};

export default ExportControls;

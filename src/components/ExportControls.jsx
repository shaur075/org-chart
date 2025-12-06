import React from 'react';
import { Download, FileText, Monitor, Image, FileType, Bug, Box, Type } from 'lucide-react';
import { exportToPDF, exportToPNG, exportToPPTX, exportToDOCX, exportTestPPTX, exportDebugBasic, exportDebugText, exportDebugNoCost, exportDebugNoAvatars } from '../utils/exportUtils';

const ExportControls = ({ elementId, nodes, edges, loadedCostPercentage }) => {
    return (
        <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Export Options</h3>
            <div className="grid grid-cols-2 gap-2">
                <button
                    onClick={() => exportToPNG(elementId)}
                    className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
                >
                    <Image className="w-4 h-4" />
                    PNG
                </button>
                <button
                    onClick={() => exportToPDF(elementId)}
                    className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
                >
                    <FileText className="w-4 h-4" />
                    PDF
                </button>
                <button
                    onClick={() => exportToPPTX(elementId, nodes, edges, loadedCostPercentage)}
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

                <div className="col-span-2 border-t border-slate-200 my-2 pt-2">
                    <p className="text-xs text-slate-500 mb-2 font-medium">Debug Tools</p>
                    <div className="grid grid-cols-3 gap-2">
                        <button
                            onClick={exportTestPPTX}
                            className="flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-300 rounded-md hover:bg-amber-100 transition-colors"
                        >
                            <Bug className="w-3 h-3" />
                            Test
                        </button>
                        <button
                            onClick={() => exportDebugBasic(elementId, nodes, edges)}
                            className="flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-300 rounded-md hover:bg-amber-100 transition-colors"
                        >
                            <Box className="w-3 h-3" />
                            Geom
                        </button>
                        <button
                            onClick={() => exportDebugText(elementId, nodes)}
                            className="flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-300 rounded-md hover:bg-amber-100 transition-colors"
                        >
                            <Type className="w-3 h-3" />
                            Text
                        </button>
                        <button
                            onClick={() => exportDebugNoCost(elementId, nodes, edges)}
                            className="flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-300 rounded-md hover:bg-amber-100 transition-colors"
                        >
                            <Monitor className="w-3 h-3" />
                            No Cost
                        </button>
                        <button
                            onClick={() => exportDebugNoAvatars(elementId, nodes, edges, loadedCostPercentage)}
                            className="col-span-3 flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-300 rounded-md hover:bg-amber-100 transition-colors"
                        >
                            <Bug className="w-3 h-3" />
                            Full (No Avatars)
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ExportControls;

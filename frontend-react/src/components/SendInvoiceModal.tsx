import React, { useState, useEffect } from 'react';
import { projectService } from '../services/projectService';

export default function SendInvoiceModal({ isOpen, onClose, user, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [periodCovered, setPeriodCovered] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [customNotes, setCustomNotes] = useState('Favor realizar transferencia bancaria y enviar el volante o comprobante por este medio o vía WhatsApp para su validación inmediata.');
  const [selectedProjects, setSelectedProjects] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);

  useEffect(() => {
    if (isOpen && user) {
      setError(null);
      setSuccessMsg('');
      const randomNum = Math.floor(10000 + Math.random() * 90000);
      setInvoiceNumber(`INV-${randomNum}`);
      
      const currentMonth = new Date().toLocaleString('es-ES', { month: 'long' });
      const currentYear = new Date().getFullYear();
      setPeriodCovered(`${currentMonth.charAt(0).toUpperCase() + currentMonth.slice(1)} ${currentYear}`);
      
      setPaymentStatus(user.plan?.status === 'paid' ? 'paid' : 'pending');

      const userProjects = user.assignedProjects && user.assignedProjects.length > 0
        ? user.assignedProjects
        : [
            {
              projectId: 'PRJ-CUADRE',
              projectName: 'CuadreEnv SaaS',
              price: user.plan?.price || 49,
              status: user.plan?.status || 'active'
            }
          ];

      setSelectedProjects(userProjects);
      const sum = userProjects.reduce((acc, p) => acc + Number(p.price || 0), 0);
      setTotalAmount(sum > 0 ? sum : (user.plan?.price || 49));
    }
  }, [isOpen, user]);

  if (!isOpen || !user) return null;

  const handleToggleProject = (project) => {
    let updated;
    const exists = selectedProjects.some(p => p.projectId === project.projectId);
    if (exists) {
      if (selectedProjects.length === 1) return; // Al menos un proyecto
      updated = selectedProjects.filter(p => p.projectId !== project.projectId);
    } else {
      updated = [...selectedProjects, project];
    }
    setSelectedProjects(updated);
    const sum = updated.reduce((acc, p) => acc + Number(p.price || 0), 0);
    setTotalAmount(sum);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const payload = {
        invoiceNumber,
        periodCovered,
        paymentStatus,
        customNotes,
        projects: selectedProjects,
        totalAmount: Number(totalAmount),
        currency: user.plan?.currency || 'USD'
      };

      const res = await projectService.sendInvoice(user.id, payload);
      setSuccessMsg(`¡Factura ${res.invoiceNumber || invoiceNumber} enviada con éxito a ${user.email}!`);
      setTimeout(() => {
        if (onSuccess) onSuccess(res);
        onClose();
      }, 1800);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Error al enviar la factura por correo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-100 transform transition-all">
        {/* Header */}
        <div className="bg-[#14131F] px-6 py-5 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#4B3FDE]/30 flex items-center justify-center text-[#9A97B3]">
              <svg className="w-5 h-5 text-[#857BF5]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Enviar Factura Digital</h3>
              <p className="text-xs text-slate-300">Despacho oficial vía Gmail SMTP a {user.email}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSend} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
              <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>{successMsg}</span>
            </div>
          )}

          {/* Client summary badge */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-500 font-medium">Cliente Destinatario:</div>
              <div className="text-sm font-bold text-slate-800">{user.fullName}</div>
              <div className="text-xs text-slate-500">{user.companyName || 'Sin Empresa'} &bull; {user.email}</div>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Factura</span>
              <div className="text-lg font-extrabold text-[#4B3FDE]">${totalAmount} {user.plan?.currency || 'USD'}</div>
            </div>
          </div>

          {/* Row: Invoice No & Period */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Número de Factura</label>
              <input
                type="text"
                required
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#4B3FDE] focus:border-transparent outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Período Facturado</label>
              <input
                type="text"
                required
                value={periodCovered}
                onChange={(e) => setPeriodCovered(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#4B3FDE] focus:border-transparent outline-none"
              />
            </div>
          </div>

          {/* Project selection list */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Proyectos / Servicios a incluir en la factura
            </label>
            <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
              {(user.assignedProjects && user.assignedProjects.length > 0 ? user.assignedProjects : selectedProjects).map((prj) => {
                const isChecked = selectedProjects.some(p => p.projectId === prj.projectId);
                return (
                  <div
                    key={prj.projectId}
                    onClick={() => handleToggleProject(prj)}
                    className={`flex items-center justify-between p-2.5 rounded-lg border text-sm cursor-pointer transition ${
                      isChecked
                        ? 'border-[#4B3FDE] bg-[#4B3FDE]/5 text-slate-800'
                        : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}} // handled by parent div
                        className="rounded text-[#4B3FDE] focus:ring-[#4B3FDE] w-4 h-4 cursor-pointer"
                      />
                      <span className="font-medium text-xs text-slate-800">{prj.projectName || prj.name || prj.projectId}</span>
                    </div>
                    <span className="text-xs font-semibold text-[#4B3FDE]">
                      ${prj.price || 0} USD
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Payment Status */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Estado de Pago a reflejar</label>
            <div className="grid grid-cols-2 gap-3">
              <label className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer text-xs font-medium transition ${
                paymentStatus === 'paid' ? 'border-emerald-500 bg-emerald-50/50 text-emerald-800 font-bold' : 'border-slate-200 text-slate-600'
              }`}>
                <input
                  type="radio"
                  name="paymentStatus"
                  value="paid"
                  checked={paymentStatus === 'paid'}
                  onChange={() => setPaymentStatus('paid')}
                  className="text-emerald-600 focus:ring-emerald-500"
                />
                <span>Pagada (Comprobante emitido)</span>
              </label>
              <label className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer text-xs font-medium transition ${
                paymentStatus === 'pending' ? 'border-amber-500 bg-amber-50/50 text-amber-800 font-bold' : 'border-slate-200 text-slate-600'
              }`}>
                <input
                  type="radio"
                  name="paymentStatus"
                  value="pending"
                  checked={paymentStatus === 'pending'}
                  onChange={() => setPaymentStatus('pending')}
                  className="text-amber-600 focus:ring-amber-500"
                />
                <span>Pendiente de Pago (Cobro)</span>
              </label>
            </div>
          </div>

          {/* Custom Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Instrucciones y Notas personalizadas para el cliente
            </label>
            <textarea
              rows={2}
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="Ej: Favor transferir a la cuenta BHD #... y notificar."
              className="w-full text-xs border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-[#4B3FDE] focus:border-transparent outline-none resize-none"
            ></textarea>
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || selectedProjects.length === 0}
              className="px-5 py-2.5 bg-[#4B3FDE] hover:bg-[#3D32B8] text-white text-xs font-bold rounded-xl shadow-lg shadow-[#4B3FDE]/25 transition flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-3.5 w-3.5 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                  </svg>
                  <span>Enviando por Gmail...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  <span>Enviar Factura por Gmail</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

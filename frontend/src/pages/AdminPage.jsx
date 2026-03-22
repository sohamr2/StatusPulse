import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Pencil, Trash2, Check, X, WifiOff, LogOut } from 'lucide-react'
import { fetchStatuses, createStatus, updateStatus, deleteStatus } from '../api'
import { useAuth } from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import ServiceForm from '../components/ServiceForm'
import EditModal from '../components/EditModal'

export default function AdminPage() {
  const { logout, user } = useAuth()
  const navigate = useNavigate()
  const [statuses, setStatuses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editTarget, setEditTarget] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const load = useCallback(async () => {
    try {
      const data = await fetchStatuses()
      setStatuses(data)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleCreate = async (data) => {
    await createStatus(data)
    load()
  }

  const handleUpdate = async (data) => {
    await updateStatus(editTarget.id, data)
    setEditTarget(null)
    load()
  }

  const handleDelete = async (id) => {
    await deleteStatus(id)
    setDeleteConfirm(null)
    load()
  }

  return (
    <div className="min-h-dvh bg-slate-50">
      {/* Nav */}
      <header className="bg-white border-b border-slate-100 px-4 sm:px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Public page
          </Link>
          <span className="text-slate-200 select-none">|</span>
          <span className="text-sm font-semibold text-slate-900">Admin Panel</span>
          <div className="ml-auto flex items-center gap-3">
            {user && (
              <span className="text-xs text-slate-400 hidden sm:block">{user.email}</span>
            )}
            <button
              onClick={() => { logout(); navigate('/login') }}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-700 transition-colors duration-150 cursor-pointer"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Add Service */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-4">
            Add Service
          </h2>
          <div className="bg-white border border-slate-100 rounded-lg p-5 sm:p-6">
            <ServiceForm onSubmit={handleCreate} />
          </div>
        </section>

        {/* Services list */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-4">
            Services
          </h2>

          {loading && (
            <div className="space-y-2" aria-busy="true" aria-label="Loading services">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          )}

          {error && (
            <div
              className="flex items-start gap-3 px-5 py-4 bg-red-50 border border-red-200 rounded-lg"
              role="alert"
            >
              <WifiOff className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-red-800">Could not load services</p>
                <p className="text-xs text-red-600 mt-0.5">{error}</p>
                <button
                  onClick={load}
                  className="mt-2 text-xs font-medium text-red-700 underline hover:no-underline cursor-pointer"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {!loading && !error && (
            <div className="bg-white border border-slate-100 rounded-lg divide-y divide-slate-100 overflow-hidden">
              {statuses.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <p className="text-sm text-slate-400">No services yet. Add one above.</p>
                </div>
              ) : (
                statuses.map((service) => (
                  <div
                    key={service.id}
                    className="flex items-center justify-between px-5 py-4"
                  >
                    {/* Info */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{service.name}</p>
                        {service.url ? (
                          <p className="text-xs text-slate-400 mt-0.5 truncate font-mono">{service.url}</p>
                        ) : service.description ? (
                          <p className="text-xs text-slate-400 mt-0.5 truncate">{service.description}</p>
                        ) : null}
                      </div>
                      <StatusBadge status={service.status} />
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 flex-shrink-0 ml-4">
                      {deleteConfirm === service.id ? (
                        <>
                          <span className="text-xs text-red-600 mr-1 font-medium">Delete?</span>
                          <button
                            onClick={() => handleDelete(service.id)}
                            aria-label="Confirm delete"
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors duration-150 cursor-pointer"
                          >
                            <Check className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(null)}
                            aria-label="Cancel delete"
                            className="p-1.5 text-slate-400 hover:bg-slate-50 rounded transition-colors duration-150 cursor-pointer"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => setEditTarget(service)}
                            aria-label={`Edit ${service.name}`}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded transition-colors duration-150 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(service.id)}
                            aria-label={`Delete ${service.name}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors duration-150 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      </main>

      {editTarget && (
        <EditModal
          service={editTarget}
          onSave={handleUpdate}
          onClose={() => setEditTarget(null)}
        />
      )}
    </div>
  )
}

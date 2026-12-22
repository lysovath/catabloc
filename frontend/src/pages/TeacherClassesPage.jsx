import { useState } from 'react'
import { Footer, Navbar } from '../components/layout'
import ClassInvitationsModal from '../features/classes/ClassInvitationsModal'
import ClassStudentsModal from '../features/classes/ClassStudentsModal'
import ClassTasksPanel from '../features/classes/ClassTasksPanel'
import CreateClassModal from '../features/classes/CreateClassModal'
import { useGetClassesQuery } from '../services/api'

export default function TeacherClassesPage() {
  const { data: classes = [], isLoading, error } = useGetClassesQuery()
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [activeModal, setActiveModal] = useState(null)
  const [notice, setNotice] = useState('')

  const activeClassroom = activeModal
    ? classes.find((cls) => cls.id === activeModal.classId) ?? null
    : null

  return (
    <div className="min-h-screen bg-white text-black font-sans flex flex-col">
      <Navbar
        showLinks
        showSignUp={false}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-6">
        <header className="bg-brand-blue border-2 border-black rounded-xl p-6 text-white shadow-[6px_6px_0px_#000] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-retro text-xl md:text-2xl font-bold uppercase">
              Teacher Classrooms
            </h1>
            <p className="text-sm text-white/90 mt-2">
              Manage your classrooms, tasks, students, and invitation links.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setNotice('')
              setIsCreateModalOpen(true)
            }}
            className="self-start sm:self-center whitespace-nowrap rounded-md border-2 border-black bg-yellow-400 px-5 py-2.5 font-retro text-xs font-bold text-black shadow-[3px_3px_0px_#000] hover:bg-yellow-300 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
          >
            + CREATE CLASS
          </button>
        </header>

        {notice && (
          <p role="status" className="bg-emerald-100 border-2 border-emerald-700 rounded-lg p-3 text-emerald-900 text-sm">
            {notice}
          </p>
        )}

        <section aria-labelledby="classrooms-heading" className="space-y-4">
          <h2 id="classrooms-heading" className="font-retro text-base font-bold uppercase">
            Your classrooms
          </h2>

          {isLoading && <p role="status" className="text-sm text-gray-600">Loading classrooms...</p>}
          {error && <p role="alert" className="rounded-lg border-2 border-red-600 bg-red-50 p-4 text-sm text-red-800">{error.message}</p>}

          {!isLoading && !error && classes.length === 0 && (
            <p className="rounded-xl border-2 border-dashed border-gray-400 bg-white p-8 text-center text-sm text-gray-600">
              You haven’t created any classrooms yet.
            </p>
          )}

          {!isLoading && !error && classes.length > 0 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {classes.map((classroom) => (
                <article
                  key={classroom.id}
                  className="flex flex-col rounded-xl border-2 border-black bg-white p-5 shadow-[5px_5px_0px_#000]"
                >
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-retro text-sm font-bold text-black">
                        {classroom.name}
                      </h3>
                      <span className="shrink-0 rounded border-2 border-black bg-gray-100 px-2 py-0.5 font-retro text-[10px] font-bold text-black">
                        {classroom.code}
                      </span>
                    </div>

                    {classroom.description && (
                      <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                        {classroom.description}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-3 text-xs text-gray-600">
                      <span>
                        <span className="font-bold text-black">{classroom.taskCount}</span>{' '}
                        {classroom.taskCount === 1 ? 'task' : 'tasks'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <span className="font-bold text-black">{classroom.studentCount}</span>{' '}
                        {classroom.studentCount === 1 ? 'student' : 'students'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <span className="font-bold text-black">{classroom.invitationCount}</span>{' '}
                        {classroom.invitationCount === 1 ? 'link' : 'links'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2 border-t-2 border-gray-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setActiveModal({ type: 'tasks', classId: classroom.id })}
                      className="rounded-md border-2 border-black bg-brand-blue px-2 py-2 font-retro text-[10px] font-bold text-white shadow-[2px_2px_0px_#000] hover:bg-brand-blue-hover active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                    >
                      TASKS
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModal({ type: 'students', classId: classroom.id })}
                      className="rounded-md border-2 border-black bg-white px-2 py-2 font-retro text-[10px] font-bold text-black shadow-[2px_2px_0px_#000] hover:bg-gray-100 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                    >
                      STUDENTS
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModal({ type: 'invitations', classId: classroom.id })}
                      className="rounded-md border-2 border-black bg-yellow-400 px-2 py-2 font-retro text-[10px] font-bold text-black shadow-[2px_2px_0px_#000] hover:bg-yellow-300 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                    >
                      LINKS
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {isCreateModalOpen && (
        <CreateClassModal
          onClose={() => setIsCreateModalOpen(false)}
          onCreated={() => {
            setIsCreateModalOpen(false)
            setNotice('Classroom created.')
          }}
        />
      )}

      {activeClassroom && activeModal?.type === 'tasks' && (
        <ClassTasksPanel
          classroom={activeClassroom}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeClassroom && activeModal?.type === 'students' && (
        <ClassStudentsModal
          classroom={activeClassroom}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeClassroom && activeModal?.type === 'invitations' && (
        <ClassInvitationsModal
          classroom={activeClassroom}
          onClose={() => setActiveModal(null)}
        />
      )}

      <Footer />
    </div>
  )
}

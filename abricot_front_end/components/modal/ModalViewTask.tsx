'use client'
import { useState } from 'react'
import type { Task } from '@/lib/api'
import {
  fetchCreateComment,
  fetchDeleteComment,
  fetchProjects,
  fetchProjectTasks,
} from '@/lib/api'
import ModalEditTask from '@/components/modal/ModalEditTask'
import StatusBadge from '@/components/ui/StatusBadge'
import { Calendar, Folder, MessageSquare } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { getInitiales } from '@/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchProfile } from '@/lib/api'
import { useModal } from '@/components/providers/ModalProvider'

export default function ModalViewTask({
  task,
  projectName,
}: {
  task: Task
  projectName?: string
}) {
  const [content, setContent] = useState('')
  const [openCommentMenu, setOpenCommentMenu] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const { setContentModal } = useModal()

  const { data: profileData } = useQuery({
    queryKey: ['profile'],
    queryFn: fetchProfile,
  })

  const { data: projectsData } = useQuery({
    queryKey: ['projects'],
    queryFn: fetchProjects,
  })

  // Commentaires en direct : on s'abonne à la même query que celle invalidée
  // après envoi/suppression, pour que la modale se rafraîchisse automatiquement.
  const { data: tasksData } = useQuery({
    queryKey: ['project-tasks', task.projectId],
    queryFn: () => fetchProjectTasks(task.projectId),
  })
  const liveTask = tasksData?.data?.tasks.find((t) => t.id === task.id)
  const comments = liveTask?.comments ?? task.comments

  const currentUser = profileData?.data?.user
  const currentProject = projectsData?.data?.projects?.find(
    (p) => p.id === task.projectId
  )
  const userRole = currentProject?.userRole
  // Modération des commentaires réservée à l'admin du projet (l'auteur peut toujours supprimer le sien)
  const canEditComment = userRole === 'ADMIN'

  const { mutate: deleteComment } = useMutation({
    mutationFn: (commentId: string) =>
      fetchDeleteComment(task.projectId, task.id, commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['project-tasks', task.projectId],
      })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      setOpenCommentMenu(null)
    },
  })

  const { mutate: sendComment, isPending } = useMutation({
    mutationFn: () => fetchCreateComment(task.projectId, task.id, { content }),
    onSuccess: () => {
      setContent('')
      queryClient.invalidateQueries({
        queryKey: ['project-tasks', task.projectId],
      })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })

  return (
    <>
      <div className="flex flex-col px-2 pb-6 pt-6 sm:px-8 min-w-0">
        <div className="flex flex-nowrap items-center justify-between gap-3 pr-9">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 leading-tight break-words min-w-0">
              {task.title}
            </h1>
            <StatusBadge status={task.status} />
          </div>
          {/* Ouvre la modale d'édition — accessible à tout membre du projet */}
          {currentProject && (
            <button
              onClick={() =>
                setContentModal(
                  <ModalEditTask
                    task={task as any}
                    project={currentProject}
                    onBack={() =>
                      setContentModal(
                        <ModalViewTask task={task} projectName={projectName} />
                      )
                    }
                  />
                )
              }
              className="flex-shrink-0 text-sm px-4 py-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 text-zinc-600 transition-colors"
            >
              Modifier
            </button>
          )}
        </div>

        {task.description && (
          <p className="mt-3.5 text-[15px] leading-relaxed text-zinc-500">
            {task.description}
          </p>
        )}

        <div className="my-6 h-px bg-zinc-100" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-zinc-50 px-3.5 py-3">
            <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] bg-[#D3590B]/10 text-[#D3590B]">
              <Folder size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                Projet
              </p>
              <p className="mt-0.5 truncate text-sm font-medium text-zinc-800">
                {projectName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-zinc-50 px-3.5 py-3">
            <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] bg-[#D3590B]/10 text-[#D3590B]">
              <Calendar size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                Échéance
              </p>
              <p className="mt-0.5 truncate text-sm font-medium text-zinc-800">
                {task.dueDate
                  ? format(new Date(task.dueDate), 'd MMMM yyyy', {
                      locale: fr,
                    })
                  : 'Aucune échéance'}
              </p>
            </div>
          </div>
        </div>

        {task.assignees.length > 0 && (
          <div className="mt-8">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              Assigné à
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {task.assignees.map((assignee) => (
                <div
                  key={assignee.id}
                  className="flex items-center gap-2.5 rounded-full border border-zinc-100 bg-zinc-50 py-[5px] pl-[5px] pr-3"
                >
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold uppercase ${assignee.user.email === currentUser?.email ? 'bg-[#D3590B]/10 text-gray-900' : 'bg-zinc-200 text-zinc-600'}`}
                  >
                    {getInitiales(assignee.user.name ?? assignee.user.email)}
                  </div>
                  <span className="text-sm font-medium text-zinc-700">
                    {assignee.user.name ?? assignee.user.email}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── Commentaires ─── */}
        <div className="mt-10">
          <div className="mb-4 flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              Commentaires
            </span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-zinc-100 px-1.5 text-[11px] font-semibold text-zinc-500">
              {comments.length}
            </span>
          </div>

          {comments.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-200 bg-zinc-50 px-4 py-7 mb-4">
              <MessageSquare size={22} className="text-zinc-300" />
              <span className="text-sm text-zinc-500">
                Aucun commentaire pour le moment
              </span>
            </div>
          )}

          {comments.length > 0 && (
            <div className="flex flex-col gap-3 mb-4">
              {comments.map((comment) => (
                <div key={comment.id} className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold uppercase flex-shrink-0 ${comment.author.email === currentUser?.email ? 'bg-[#D3590B]/10 text-gray-900' : 'bg-zinc-200 text-zinc-600'}`}
                  >
                    {getInitiales(comment.author.name ?? comment.author.email)}
                  </div>
                  <div className="flex-1 min-w-0 bg-zinc-50 rounded-xl px-3 py-2">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="min-w-0 flex flex-col sm:flex-row sm:items-center sm:gap-2">
                        <p className="text-sm font-medium text-zinc-800 truncate">
                          {comment.author.name ?? comment.author.email}
                        </p>
                        <p className="text-xs text-zinc-500 whitespace-nowrap">
                          {format(new Date(comment.createdAt), 'd MMM, HH:mm', {
                            locale: fr,
                          })}
                        </p>
                      </div>
                      {(comment.author.email === currentUser?.email ||
                        canEditComment) && (
                        <div className="relative flex-shrink-0">
                          <button
                            onClick={() =>
                              setOpenCommentMenu(
                                openCommentMenu === comment.id
                                  ? null
                                  : comment.id
                              )
                            }
                            aria-label="Options du commentaire"
                            className="text-zinc-600 hover:text-zinc-900 text-lg leading-none px-1"
                          >
                            ···
                          </button>
                          {openCommentMenu === comment.id && (
                            <div className="absolute right-0 top-6 bg-white rounded-xl shadow-lg border p-1 z-50 min-w-[140px]">
                              <button
                                onClick={() => deleteComment(comment.id)}
                                className="w-full px-3 py-2 text-sm text-red-600 hover:bg-zinc-100 rounded-lg text-left"
                              >
                                Supprimer
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <p className="text-sm text-zinc-500 break-words">
                      {comment.content}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Input ajout commentaire */}
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#D3590B] to-[#E8843F] flex items-center justify-center text-xs font-semibold uppercase text-white flex-shrink-0 mt-2">
              {currentUser
                ? getInitiales(currentUser.name ?? currentUser.email)
                : '?'}
            </div>
            <div className="flex-1 min-w-0 flex flex-col gap-2">
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Ajouter un commentaire..."
                aria-label="Ajouter un commentaire..."
                className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700 placeholder:text-zinc-400 outline-none focus:border-zinc-300 min-h-[60px]"
                rows={2}
              />
              <button
                onClick={() => sendComment()}
                disabled={!content.trim() || isPending}
                className="self-end px-5 py-2 rounded-xl bg-zinc-200 text-zinc-600 text-sm font-medium disabled:opacity-50 enabled:bg-[#1F1F1F] enabled:text-white transition-colors"
              >
                {isPending ? 'Envoi...' : 'Envoyer'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import catSprite from '../../../assets/catabloc-logo.svg'
import { useAuth } from '../../auth'
import {
  useGetAiChatHistoryQuery,
  useGetAiChatSuggestionsQuery,
  useSendAiChatMessageMutation,
} from '../../../services/api'
import { serializeAst } from './astUtils'

const MAX_MESSAGE_LENGTH = 500
const DEFAULT_SUGGESTIONS = [
  'What can you help me with?',
  'How do the blocks and game flow work?',
  'Check my current blocks',
]

export default function CatTutorButton({
  level,
  workspaceBlocks = [],
  lastError = null,
}) {
  const { isAuthenticated } = useAuth()
  const levelId = Number(level?.id)
  const canLoadHistory = isAuthenticated && Number.isInteger(levelId) && levelId > 0
  const {
    currentData: chatHistory,
    isError: historyLoadFailed,
  } = useGetAiChatHistoryQuery(levelId, { skip: !canLoadHistory })
  const [sendMessage, { isLoading: isSending }] = useSendAiChatMessageMutation()
  const [isOpen, setIsOpen] = useState(false)
  const { data: suggestionsData } = useGetAiChatSuggestionsQuery(undefined, {
    skip: !isOpen || Boolean(chatHistory?.suggestions?.length),
  })
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState([])
  const [errorMessage, setErrorMessage] = useState(null)
  const messagesEndRef = useRef(null)

  const savedMessages = useMemo(
    () => chatHistory?.messages?.map(({ role, content }) => ({ role, content })) || [],
    [chatHistory],
  )
  const displayedMessages = messages.length > 0 ? messages : savedMessages
  const suggestedMessages = useMemo(() => {
    const source = chatHistory?.suggestions?.length
      ? chatHistory.suggestions
      : suggestionsData?.suggestions?.length
        ? suggestionsData.suggestions
        : DEFAULT_SUGGESTIONS
    return source.slice(0, 3)
  }, [chatHistory, suggestionsData])

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [isOpen, isSending, displayedMessages])

  const sendChatText = async (rawText) => {
    const content = rawText.trim()
    if (!content || isSending) return

    const nextMessages = [...displayedMessages, { role: 'user', content }]
    setMessages(nextMessages)
    setDraft('')
    setErrorMessage(null)

    try {
      const response = await sendMessage({
        messages: nextMessages.slice(-10),
        ...(canLoadHistory ? { levelId } : {}),
        levelTitle: level?.title || 'Game Level',
        goalDescription: level?.description || '',
        theoryText: level?.theoryText || level?.chapter?.description || '',
        startConfig: level?.startConfig || undefined,
        goalConfig: level?.goalConfig || undefined,
        currentBlocks: serializeAst(workspaceBlocks),
        lastError: lastError || undefined,
        obstacles: (level?.mapLayout?.obstacles || []).map(({ type, x, y }) => ({
          type,
          x,
          y,
        })),
      }).unwrap()

      if (typeof response.reply !== 'string' || !response.reply.trim()) {
        throw new Error('The chat API returned an empty reply')
      }

      setMessages((previous) => [...previous, { role: 'assistant', content: response.reply }])
    } catch (error) {
      console.error('Cat tutor chat error:', error)
      setErrorMessage(error?.message || 'The AI tutor could not reply. Please try again.')
    }
  }

  const handleSend = async (event) => {
    event.preventDefault()
    await sendChatText(draft)
  }

  const greeting =
    'Ask me about this level, your blocks, or how the game works.'

  return (
    <div className="fixed bottom-4 right-4 z-[60] h-14 w-14">
      {isOpen && (
        <section
          aria-label="Cat tutor chat"
          className="absolute bottom-16 right-0 flex h-[min(440px,calc(100dvh-7rem))] w-[min(360px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border-2 border-black bg-white text-black shadow-[5px_5px_0_#000]"
        >
          <header className="flex items-center justify-between border-b-2 border-black bg-brand-pink px-3 py-2">
            <div className="flex items-center gap-2">
              <img src={catSprite} alt="" className="h-7 w-7 object-contain" />
              <span className="font-retro text-xs font-bold">CAT TUTOR</span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close cat tutor chat"
              className="rounded px-2 py-1 font-bold hover:bg-white/60"
            >
              ✕
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#fffdfd] p-3 text-sm" aria-live="polite">
            <div className="mr-auto max-w-[88%] whitespace-pre-wrap break-words rounded-lg border border-black/20 bg-brand-pink/50 px-3 py-2">
              {greeting}
            </div>
            {historyLoadFailed && displayedMessages.length === 0 && (
              <p role="alert" className="text-xs text-rose-700">
                Could not load your saved chat history.
              </p>
            )}
            {displayedMessages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`max-w-[88%] whitespace-pre-wrap break-words rounded-lg border border-black/20 px-3 py-2 ${
                  message.role === 'user'
                    ? 'ml-auto bg-blue-100'
                    : 'mr-auto bg-brand-pink/50'
                }`}
              >
                {message.content}
              </div>
            ))}
            {isSending && (
              <div className="mr-auto rounded-lg border border-black/20 bg-brand-pink/50 px-3 py-2 text-gray-600">
                Thinking...
              </div>
            )}
            {errorMessage && (
              <p role="alert" className="text-xs text-rose-700">
                {errorMessage}
              </p>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-gray-200 bg-gray-50 px-2 py-2">
            {suggestedMessages.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                disabled={isSending}
                onClick={() => sendChatText(suggestion)}
                className="rounded-full border border-black/40 bg-white px-2.5 py-1 text-left text-xs font-medium text-black shadow-[1px_1px_0_#000] transition-colors hover:bg-brand-pink/40 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>

          <form onSubmit={handleSend} className="flex gap-2 border-t border-gray-200 p-2">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={MAX_MESSAGE_LENGTH}
              aria-label="Message the cat tutor"
              placeholder="Ask a question..."
              className="min-w-0 flex-1 rounded-md border border-gray-400 px-3 py-2 text-sm outline-none focus:border-brand-blue"
            />
            <button
              type="submit"
              disabled={isSending || !draft.trim()}
              className="rounded-md border-2 border-black bg-brand-blue px-3 font-bold text-white shadow-[2px_2px_0_#000] hover:bg-brand-blue-hover disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Send message"
            >
              {isSending ? '…' : '➤'}
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close cat tutor chat' : 'Open cat tutor chat'}
        className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-black bg-brand-pink shadow-[3px_3px_0_#000] transition-transform hover:scale-105 active:translate-y-0.5 active:shadow-none"
      >
        <img src={catSprite} alt="" className="h-10 w-10 object-contain" />
      </button>
    </div>
  )
}

"use client"
import { useContext, useState } from "react"
import Button from "@/components/ui/Button/Button"
import Input from "@/components/ui/Input/Input"
import AuthLayout from "@/components/auth/AuthLayout"
import PasswordInput from "@/components/auth/PasswordInput"
import { LockIcon, MailIcon, UserIcon } from "@/components/auth/FieldIcons"
import { AuthContext } from "@/context/AuthContext"
import { getAuthErrorMessage } from "@/app/utils/getAuthErrorMessage"

export default function RegisterPage() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [fieldErrors, setFieldErrors] = useState({})
  const [errorMessage, setErrorMessage] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { register } = useContext(AuthContext)

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    setFieldErrors({})
    setErrorMessage("")
    try {
      await register(name, email, password)
    } catch (error) {
      setFieldErrors(error.fieldErrors || {})
      setErrorMessage(getAuthErrorMessage(error))
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      activeHref="/register"
      title="Crea tu cuenta"
      subtitle="Empieza a controlar tu economía."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-3 dark:text-slate-100"
      >
        <div className="flex flex-col items-center mb-2">
          <Input
            text="Nombre"
            leading={<UserIcon />}
            autoComplete="name"
            className="h-12 rounded-xl"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            hasError={Boolean(fieldErrors.name)}
            placeholder="Tu nombre"
          />
        </div>
        <div className="flex flex-col items-center mb-2">
          <Input
            text="Email"
            leading={<MailIcon />}
            autoComplete="email"
            className="h-12 rounded-xl"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            hasError={Boolean(fieldErrors.email)}
            placeholder="tu@email.com"
          />
        </div>
        <div className="flex flex-col items-center mb-2">
          <PasswordInput
            text="Contraseña"
            leading={<LockIcon />}
            autoComplete="new-password"
            className="h-12 rounded-xl"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            hasError={Boolean(fieldErrors.password)}
            placeholder="Mínimo 6 caracteres"
          />
        </div>
        {errorMessage && (
          <p className="text-sm text-center text-rose-600 dark:text-rose-400">
            {errorMessage}
          </p>
        )}
        <Button className="w-full text-center rounded-xl bg-blue-700 text-white font-semibold shadow-lg shadow-blue-700/30 hover:bg-blue-800 active:scale-95 transition p-3 hover:cursor-pointer dark:bg-blue-800 dark:hover:bg-blue-700">
          {isSubmitting ? "Enviando..." : "Registrarme"}
        </Button>
      </form>
    </AuthLayout>
  )
}

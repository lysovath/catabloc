-- CreateTable
CREATE TABLE "class_invitations" (
    "id" SERIAL NOT NULL,
    "token" TEXT NOT NULL,
    "classId" INTEGER NOT NULL,
    "createdById" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "class_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "class_invitations_token_key" ON "class_invitations"("token");

-- CreateIndex
CREATE INDEX "class_invitations_classId_idx" ON "class_invitations"("classId");

-- CreateIndex
CREATE INDEX "class_invitations_createdById_expiresAt_idx" ON "class_invitations"("createdById", "expiresAt");

-- AddForeignKey
ALTER TABLE "class_invitations" ADD CONSTRAINT "class_invitations_classId_fkey" FOREIGN KEY ("classId") REFERENCES "classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_invitations" ADD CONSTRAINT "class_invitations_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

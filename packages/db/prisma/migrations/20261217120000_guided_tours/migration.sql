ALTER TABLE "User" ADD COLUMN "workspaceTourPending" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "UserTour" (
    "userId" UUID NOT NULL,
    "tourKey" TEXT NOT NULL,
    "seenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserTour_pkey" PRIMARY KEY ("userId", "tourKey"),
    CONSTRAINT "UserTour_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

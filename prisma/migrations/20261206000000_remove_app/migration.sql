-- Drop App-specific tables (removed with native App support)
-- Order matters: ApiToken references User(userId), drop it first.

-- DropTable
DROP TABLE IF EXISTS "public"."ApiToken";

-- DropTable
DROP TABLE IF EXISTS "public"."AppDevice";

-- DropTable
DROP TABLE IF EXISTS "public"."DeletedPost";


-- Fix the permissive audit_logs policy - scope to authenticated and add user_id check
DROP POLICY IF EXISTS "Admins can manage audit_logs" ON public.audit_logs;
CREATE POLICY "Authenticated can insert audit_logs" ON public.audit_logs 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can delete audit_logs" ON public.audit_logs 
FOR DELETE TO authenticated 
USING (public.has_role(auth.uid(), 'admin'));

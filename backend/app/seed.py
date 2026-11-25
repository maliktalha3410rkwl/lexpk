import asyncio

from sqlalchemy import select

from app.api.routes.templates import ensure_templates_loaded
from app.core.database import AsyncSessionLocal, Base, engine
from app.core.security import hash_password
from app.models.advocate import Advocate
from app.models.document import Document, DocumentVersion
from app.models.template import DocumentTemplate
from app.models.user import User, UserRole
from app.services.template_engine import render_template_document


async def run_seed() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        await ensure_templates_loaded(db)

        demo_users = [
            ("admin@lexpk.pk", "Zainab Malik (Admin)", "AdminPass123!", UserRole.ADMIN, "en"),
            ("lawyer@lexpk.pk", "Adv. Humayun Raza", "LawyerPass123!", UserRole.LAWYER, "en"),
            ("user@lexpk.pk", "Tariq Mahmood", "UserPass123!", UserRole.INDIVIDUAL, "ur"),
        ]
        created_users: dict[str, User] = {}
        for email, name, pw, role, lang in demo_users:
            res = await db.execute(select(User).where(User.email == email))
            user = res.scalar_one_or_none()
            if user is None:
                user = User(
                    email=email,
                    full_name=name,
                    password_hash=hash_password(pw),
                    role=role,
                    preferred_language=lang,
                )
                db.add(user)
                await db.flush()
            created_users[email] = user

        advocates = [
            {
                "full_name": "Adv. Humayun Raza",
                "bar_council_id": "PBC-LHR-4419",
                "city": "Lahore",
                "province": "Punjab",
                "specialties": ["Property & Rent Laws", "Civil Litigation"],
                "languages": ["en", "ur"],
                "experience_years": 12,
                "bio_en": "Advocate High Court specializing in Punjab Rented Premises Act 2009 and commercial leases.",
                "bio_ur": "ہائی کورٹ ایڈووکیٹ، کرایہ داری اور تجارتی معاہدوں کے ماہر۔",
                "consultation_fee_pkr": 5000,
                "contact_email": "humayun.raza@chambers.pk",
            },
            {
                "full_name": "Adv. Mehwish Siddiqui",
                "bar_council_id": "SBC-KHI-8821",
                "city": "Karachi",
                "province": "Sindh",
                "specialties": ["Corporate & SECP", "Employment Contracts", "NDA"],
                "languages": ["en", "ur"],
                "experience_years": 9,
                "bio_en": "Corporate counsel advising startups on Companies Act 2017, employment, and IP agreements.",
                "bio_ur": "کارپوریٹ وکیل، کمپنیز ایکٹ 2017 اور ملازمت کے معاہدوں کی ماہر۔",
                "consultation_fee_pkr": 6500,
                "contact_email": "mehwish@induslegal.pk",
            },
            {
                "full_name": "Adv. Barrister Saad Qureshi",
                "bar_council_id": "IBC-ISB-2094",
                "city": "Islamabad",
                "province": "ICT",
                "specialties": ["Contract Act 1872", "Commercial Arbitration", "Tech Law"],
                "languages": ["en", "ur"],
                "experience_years": 10,
                "bio_en": "Commercial & technology lawyer handling cross-border SaaS and service agreements.",
                "bio_ur": "تجارتی اور ٹیکنالوجی قوانین کے ماہر بیرسٹر۔",
                "consultation_fee_pkr": 8000,
                "contact_email": "saad.qureshi@capitalchambers.pk",
            },
        ]
        for adv_data in advocates:
            res = await db.execute(
                select(Advocate).where(Advocate.bar_council_id == adv_data["bar_council_id"])
            )
            if res.scalar_one_or_none() is None:
                db.add(Advocate(**adv_data))

        # Sample documents for demo user
        demo_user = created_users["user@lexpk.pk"]
        existing_docs = (
            await db.execute(select(Document).where(Document.owner_id == demo_user.id))
        ).scalars().all()
        if not existing_docs:
            tpl_res = await db.execute(
                select(DocumentTemplate).where(
                    DocumentTemplate.slug == "residential-rental-agreement"
                )
            )
            tpl = tpl_res.scalar_one_or_none()
            if tpl is not None:
                form_data = {
                    "city": "Lahore",
                    "agreement_date": "2026-11-25",
                    "landlord_name": "Tariq Mahmood",
                    "landlord_cnic": "35202-1234567-1",
                    "tenant_name": "Sanaullah Khan",
                    "tenant_cnic": "35202-7654321-3",
                    "property_address": "House 14-B, Gulberg III, Lahore",
                    "monthly_rent_pkr": 85000,
                    "security_deposit_pkr": 170000,
                    "duration_months": 11,
                    "notice_days": 30,
                }
                rendered = render_template_document(tpl.definition, form_data, "ur")
                doc = Document(
                    owner_id=demo_user.id,
                    template_slug=tpl.slug,
                    title="گلبرگ III رہائشی کرایہ نامہ",
                    language="ur",
                    status="draft",
                    form_data=form_data,
                    rendered_content=rendered,
                    current_version=1,
                )
                db.add(doc)
                await db.flush()
                db.add(
                    DocumentVersion(
                        document_id=doc.id,
                        version_number=1,
                        form_data=form_data,
                        rendered_content=rendered,
                        change_note="Seeded sample Urdu rental agreement",
                        created_by_id=demo_user.id,
                    )
                )

        await db.commit()
        print("LexPK database seeded successfully.")


if __name__ == "__main__":
    asyncio.run(run_seed())

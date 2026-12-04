import 'dotenv/config'
import prisma from '../lib/prisma'

const categoriesData = [
  {
    slug: 'medio-ambiente',
    name: 'Medio Ambiente',
    description: 'Protección y conservación del entorno natural.',
  },
  {
    slug: 'educacion',
    name: 'Educación',
    description: 'Acceso a educación de calidad y desarrollo integral.',
  },
  {
    slug: 'salud',
    name: 'Salud',
    description: 'Atención médica, investigación y bienestar.',
  },
  {
    slug: 'vivienda',
    name: 'Vivienda',
    description: 'Hábitat adecuado y desarrollo comunitario.',
  },
  {
    slug: 'derechos-humanos',
    name: 'Derechos Humanos',
    description: 'Defensa de los derechos fundamentales de las personas.',
  },
  {
    slug: 'infancia',
    name: 'Infancia',
    description: 'Protección y desarrollo de niños y niñas.',
  },
]

async function main() {
  console.log('Sincronizando categorías base en la base de datos...')

  for (const cat of categoriesData) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
      },
      create: cat,
    })
  }

  console.log(`Seeding completado: ${categoriesData.length} categorías sincronizadas.`)
}

main()
  .catch((e) => {
    console.error('Error durante el seeding:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

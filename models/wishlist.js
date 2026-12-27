'use strict';

module.exports = (sequelize, DataTypes) => {
  const Wishlist = sequelize.define(
    'Wishlist',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
      },
      manga_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'mangas',
          key: 'id',
        },
      },
      catatan: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'wishlists',
      timestamps: false,
    }
  );

  Wishlist.associate = (models) => {
    Wishlist.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'user',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
    Wishlist.belongsTo(models.Manga, {
      foreignKey: 'manga_id',
      as: 'manga',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
  };

  return Wishlist;
};
